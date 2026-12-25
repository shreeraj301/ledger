# Ledger

A shared decision and approval record for architects and their homeowner clients.

```bash
npm install
npm run dev
```

A design prototype. It opens on the Mehta residence as a 3D house, with a marker on each decision. **Homeowner** in the top bar shows the client's side. Everything is saved in the browser it runs in; there is no server or account behind it.

- `src/lib/house/plan.js` holds the house in metres. The 3D model and the drawing sheets are both made from it.
- The house is designed after Aurva Illam by Iki Builds, with its own plan, sizes and front.
