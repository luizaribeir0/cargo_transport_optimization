# CargoAI — Knapsack Optimizer (Flask Edition)

Aplicação Flask que integra as classes **AlgoritmoGenetico** e **BuscaAEstrela**
extraídas diretamente do notebook Colab (`modelos.ipynb` — Univates 2026).

## Estrutura

```
cargoai/
├── app.py              # Flask server — importa de modelos.py
├── modelos.py          # Classes do Colab: Item, AlgoritmoGenetico, BuscaAEstrela
├── requirements.txt
├── templates/
│   └── index.html
└── static/
    ├── css/style.css
    └── js/app.js
```

## Como Rodar

```bash
pip install -r requirements.txt
python app.py
# Acesse: http://localhost:5000
```

## Arquitetura

```
Frontend (JS/CSS)  ──fetch──►  Flask (app.py)  ──import──►  modelos.py
                                                              ├── Item
                                                              ├── AlgoritmoGenetico
                                                              └── BuscaAEstrela
```

## API

### POST /api/run
```json
{ "items": [...], "capacity": 50, "method": "ga"|"astar", "params": {...} }
```

### POST /api/compare
```json
{ "items": [...], "capacity": 50, "gaParams": {...}, "astarParams": {...} }
```
