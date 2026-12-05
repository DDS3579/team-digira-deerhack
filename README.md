# team-digira-deerhack
Github repo for Team Digira

# Cardamom helper


# File Structure:
alaichi/
│
├── firmware/
│   ├── main.py
│   ├── config.py
│   ├── sensors.py
│   ├── alerts.py
│   ├── network.py
│   ├── drivers/
│   │   ├── onewire.py
│   │   └── ds18x20.py
│   └── README.md
│
├── src/
│   │
│   ├── app/
│   │   ├── api/
│   │   │   ├── health/
│   │   │   │   └── route.ts
│   │   │   ├── batches/
│   │   │   │   ├── route.ts
│   │   │   │   └── [id]/
│   │   │   │       └── route.ts
│   │   │   ├── readings/
│   │   │   │   └── route.ts
│   │   │   ├── weights/
│   │   │   │   └── route.ts
│   │   │   ├── anchor/
│   │   │   │   └── route.ts
│   │   │   └── sim/
│   │   │       └── route.ts
│   │   │
│   │   ├── dashboard/
│   │   │   └── page.tsx
│   │   ├── batches/
│   │   │   ├── page.tsx
│   │   │   └── [id]/
│   │   │       └── page.tsx
│   │   ├── card/
│   │   │   └── [id]/
│   │   │       └── page.tsx
│   │   ├── page.tsx
│   │   ├── layout.tsx
│   │   └── globals.css
│   │
│   ├── components/
│   │   ├── dashboard/
│   │   │   ├── temperature-gauge.tsx
│   │   │   ├── humidity-card.tsx
│   │   │   ├── moisture-card.tsx
│   │   │   ├── temperature-chart.tsx
│   │   │   └── alert-panel.tsx
│   │   ├── batches/
│   │   │   ├── batch-form.tsx
│   │   │   ├── weight-form.tsx
│   │   │   └── batch-table.tsx
│   │   ├── layout/
│   │   │   ├── navbar.tsx
│   │   │   └── sidebar.tsx
│   │   └── ui/
│   │       └── [shadcn-components]
│   │
│   ├── lib/
│   │   ├── contracts.ts
│   │   ├── validators.ts
│   │   ├── storage.ts
│   │   ├── physics.ts
│   │   ├── simulator.ts
│   │   ├── api-client.ts
│   │   └── utils.ts
│   │
│   └── types/
│       └── index.ts
│
├── scripts/
│   └── serial-bridge.js
│
├── docs/
│   ├── architecture.md
│   └── api-contract.md
│
├── data/
│   └── .gitkeep
│
├── .env.example
├── .gitignore
├── package.json
└── README.md