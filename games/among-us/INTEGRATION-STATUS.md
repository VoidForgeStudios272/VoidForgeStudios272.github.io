# Integration status

- GitHub Pages builds and hosts the Among Us frontend only.
- The backend source and Render Blueprint are in this repository; the Node.js/Socket.IO service must be deployed separately.
- The Pages build now reads the repository Actions variable `AMONG_US_BACKEND_URL` and passes it to both the REST API and Socket.IO client build settings.
- To enable online multiplayer, deploy the Render Blueprint and set `AMONG_US_BACKEND_URL` to the backend's HTTPS origin in the repository Actions variables.
- If the variable is empty, the frontend uses same-origin requests; online rooms and matchmaking will not work on static GitHub Pages without a reverse proxy.
- No live production backend URL is assumed or hard-coded.

See `README.md`, `render.yaml`, and the upstream MIT `LICENSE` for setup and attribution.
