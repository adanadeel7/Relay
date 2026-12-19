@'
# Relay

A self-hosted, node-based workflow automation engine built with React Flow, Node.js, TypeScript, and MongoDB.

Relay lets you visually connect triggers, logic branches, and HTTP actions on a canvas, persist the graph as JSON, and execute workflows via incoming webhooks with step-by-step execution logs.

---

## Architecture

Relay is split into three decoupled layers: a React Flow canvas on the frontend, an Express API + graph execution engine on the backend, and MongoDB for persistence.

```text
[ React Flow UI ]  <── REST ──>  [ Express API ]  ──>  [ MongoDB ]
 (Canvas, Sidebar,                (Routes, Auth,        (workflows,
  Execution Logs)                  /hooks/:id)           executions)
                                        │
                                        ▼
                                 [ Execution Engine ]
                                 ├── runner.ts   (BFS traversal + IF handles)
                                 ├── resolve.ts  ({{...}} expression parser)
                                 └── registry.ts (node handlers)