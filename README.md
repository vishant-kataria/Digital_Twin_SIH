![AeroTwin](docs/showcase/banner.png)

# AeroTwin

[Open the dashboard](https://digital-twin-sih.vercel.app/) · [Frontend](aerotwin-ui/src/) · [Simulation](aerotwin-ui/data_and_model/)

A digital twin prototype for monitoring UAV piston engines, built for Smart India Hackathon 2026. A Python service streams simulated readings to a React dashboard. The interface combines a 3D engine view with telemetry charts and status indicators.

![Fleet overview in simulation mode](docs/showcase/screen.jpg)

The screenshot shows simulation mode. Live telemetry depends on a separate WebSocket service.

### From simulation to dashboard

```mermaid
flowchart LR
  Scenarios[Simulated flight conditions] --> Python[Python service]
  Model[Anomaly model] --> Python
  Python -->|WebSocket| Fleet[React fleet view]
  Fleet --> Charts[Engine readings]
  Fleet --> Engine[3D engine view]
```

### Follow a reading

1. [Scenario streamer](aerotwin-ui/data_and_model/scenario_streamer.py) supplies simulated engine conditions.
2. [Python server](aerotwin-ui/data_and_model/server.py) connects the scenario manager and [analysis engine](aerotwin-ui/data_and_model/ai_engine.py) to a WebSocket.
3. [Fleet Command](aerotwin-ui/src/FleetCommand.jsx) connects to the stream. [Live Telemetry Chart](aerotwin-ui/src/LiveTelemetryChart.jsx) and [Engine 3D View](aerotwin-ui/src/Engine3DView.jsx) handle the visual presentation.

### Run locally

Use two terminals from the repository root. Start with a dedicated Python environment and a recent Node.js installation.

**Terminal 1 · Simulation**

```sh
cd aerotwin-ui/data_and_model
python -m pip install -r requirements.txt
python server.py
```

**Terminal 2 · Dashboard**

```sh
cd aerotwin-ui
npm ci
npm run dev
```

Open the URL printed by Vite. The dashboard defaults to `ws://localhost:8000`. If the Python service uses another port, set `VITE_WS_URL` in `aerotwin-ui/.env.local` and restart Vite.

### Check the setup

Run `npm run lint` and `npm run build` inside `aerotwin-ui/`. If the page renders without telemetry, check that the Python process is still running and that its port matches the browser connection.

The repository includes sample datasets and model artifacts. Treat the output as a simulation for demonstration and learning. It has not been validated for operational flight decisions.
