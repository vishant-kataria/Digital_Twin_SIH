"""Run with python -m unittest test_stream from data_and_model."""
import asyncio
import json
import unittest
from contextlib import suppress
from urllib.request import urlopen

from websockets.asyncio.client import connect
from websockets.asyncio.server import serve

from server import broadcast_telemetry, health_check, telemetry_handler


def reject_nonfinite(value):
    raise ValueError(f"Non-finite telemetry value: {value}")


def probe(url):
    with urlopen(url, timeout=5) as response:
        return response.status


async def receive_target(client, target):
    await client.send(json.dumps({"type": "SELECT_DRONE", "drone_id": target}))
    async with asyncio.timeout(6):
        while True:
            frame = json.loads(await client.recv(), parse_constant=reject_nonfinite)
            if frame["drone_id"] == target:
                return frame


class TelemetryTests(unittest.IsolatedAsyncioTestCase):
    async def test_dashboard_stream(self):
        async with serve(telemetry_handler, "127.0.0.1", 0, process_request=health_check) as srv:
            address = f"127.0.0.1:{srv.sockets[0].getsockname()[1]}"
            self.assertEqual(await asyncio.to_thread(probe, f"http://{address}/healthz"), 200)
            broadcaster = asyncio.create_task(broadcast_telemetry())
            try:
                async with connect(f"ws://{address}/") as client:
                    fleet = await receive_target(client, "FLEET_RADAR")
                    self.assertEqual(len(fleet["fleet_status"]), 11)
                    a = await receive_target(client, "TAPAS-03")
                    b = await receive_target(client, "TAPAS-03")
                    self.assertNotEqual(a["telemetry"], b["telemetry"])
                    self.assertIn("severity", b["ai_analytics"])
            finally:
                broadcaster.cancel()
                with suppress(asyncio.CancelledError):
                    await broadcaster
