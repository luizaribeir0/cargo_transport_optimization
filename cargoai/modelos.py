"""
modelos.py — Algoritmos de otimização extraídos do notebook CargoAI (Univates 2026)

Contém as classes originais do Colab:
  - Item            : dataclass do problema
  - AlgoritmoGenetico : meta-heurística evolutiva
  - BuscaAEstrela     : busca A* com heurística admissível (mochila fracionária)

Adaptações para uso no Flask:
  - Removidas chamadas a matplotlib / pandas (só necessárias no Colab)
  - Verbosidade controlada pelo parâmetro verbose=False por padrão
  - Tipos de retorno preservados integralmente (dicts idênticos ao Colab)
"""

import numpy as np
import heapq
import time
import random
from copy import deepcopy
from dataclasses import dataclass, field
from typing import List, Tuple, Optional


# ═══════════════════════════════════════════════════════════════
#  MODELAGEM DO PROBLEMA
# ═══════════════════════════════════════════════════════════════

@dataclass
class Item:
    id: int
    nome: str
    peso: float   # kg
    valor: float  # R$

    @property
    def razao(self) -> float:
        """Razão valor/peso — usada para ordenação na heurística A*"""
        return self.valor / self.peso

    def __repr__(self):
        return f"Item({self.id}: {self.nome}, {self.peso}kg, R${self.valor}, razão={self.razao:.2f})"


# ═══════════════════════════════════════════════════════════════
#  ALGORITMO GENÉTICO
# ═══════════════════════════════════════════════════════════════

class AlgoritmoGenetico:
    """Algoritmo Genético para o Problema da Mochila"""

    def __init__(
        self,
        items: List[Item],
        capacidade: float,
        tamanho_pop: int = 60,
        geracoes: int = 200,
        taxa_crossover: float = 0.85,
        taxa_mutacao: float = 0.02,
        tamanho_torneio: int = 5,
        elitismo: int = 3,
        seed: int = 42,
    ):
        self.items           = items
        self.capacidade      = capacidade
        self.tamanho_pop     = tamanho_pop
        self.geracoes        = geracoes
        self.taxa_crossover  = taxa_crossover
        self.taxa_mutacao    = taxa_mutacao
        self.tamanho_torneio = tamanho_torneio
        self.elitismo        = elitismo
        self.n               = len(items)
        np.random.seed(seed)

        # Histórico para visualização
        self.historico_melhor: List[float] = []
        self.historico_medio:  List[float] = []
        self.historico_pior:   List[float] = []
        self.melhor_solucao:   Optional[np.ndarray] = None
        self.melhor_valor:     float = -np.inf
        self.tempo_execucao:   float = 0.0
        self.avaliacoes_total: int   = 0

    # ── Decodificação ────────────────────────────────────────────
    def decodificar(self, cromossomo: np.ndarray) -> Tuple[float, float]:
        """Retorna (peso_total, valor_total) de um cromossomo"""
        peso  = float(np.dot(cromossomo, [it.peso  for it in self.items]))
        valor = float(np.dot(cromossomo, [it.valor for it in self.items]))
        return peso, valor

    # ── Fitness ──────────────────────────────────────────────────
    def fitness(self, cromossomo: np.ndarray) -> float:
        """Fitness com penalização suave por excesso de peso"""
        peso, valor = self.decodificar(cromossomo)
        if peso > self.capacidade:
            return valor * (self.capacidade / peso) * 0.5
        return valor

    def fitness_real(self, cromossomo: np.ndarray) -> float:
        """Retorna valor real (só se respeitar capacidade, senão -1)"""
        peso, valor = self.decodificar(cromossomo)
        return valor if peso <= self.capacidade else -1.0

    # ── Operadores Genéticos ──────────────────────────────────────
    def populacao_inicial(self) -> np.ndarray:
        """Gera população inicial aleatória"""
        return np.random.randint(0, 2, (self.tamanho_pop, self.n))

    def selecao_torneio(self, populacao: np.ndarray, fitnesses: np.ndarray) -> np.ndarray:
        """Seleção por torneio: escolhe k indivíduos aleatórios, retorna o melhor"""
        indices = np.random.choice(len(populacao), self.tamanho_torneio, replace=False)
        melhor_idx = indices[np.argmax(fitnesses[indices])]
        return populacao[melhor_idx].copy()

    def crossover_1pt(self, pai1: np.ndarray, pai2: np.ndarray) -> Tuple[np.ndarray, np.ndarray]:
        """Crossover de 1 ponto"""
        if np.random.random() < self.taxa_crossover:
            ponto  = np.random.randint(1, self.n)
            filho1 = np.concatenate([pai1[:ponto], pai2[ponto:]])
            filho2 = np.concatenate([pai2[:ponto], pai1[ponto:]])
            return filho1, filho2
        return pai1.copy(), pai2.copy()

    def mutacao(self, cromossomo: np.ndarray) -> np.ndarray:
        """Mutação por inversão de bits"""
        mascara   = np.random.random(self.n) < self.taxa_mutacao
        resultado = cromossomo.copy()
        resultado[mascara] = 1 - resultado[mascara]
        return resultado

    # ── Loop Principal ────────────────────────────────────────────
    def executar(self, verbose: bool = False) -> dict:
        """Executa o algoritmo genético e retorna os resultados"""
        t0 = time.time()

        populacao = self.populacao_inicial()
        fitnesses = np.array([self.fitness(c) for c in populacao])
        self.avaliacoes_total = len(populacao)

        self.historico_melhor = []
        self.historico_medio  = []
        self.historico_pior   = []

        for ger in range(self.geracoes):
            # Elitismo: preserva os melhores
            elite_idx = np.argsort(fitnesses)[::-1][:self.elitismo]
            nova_pop  = [populacao[i].copy() for i in elite_idx]

            # Gerar novos indivíduos
            while len(nova_pop) < self.tamanho_pop:
                p1 = self.selecao_torneio(populacao, fitnesses)
                p2 = self.selecao_torneio(populacao, fitnesses)
                f1, f2 = self.crossover_1pt(p1, p2)
                f1 = self.mutacao(f1)
                f2 = self.mutacao(f2)
                nova_pop.append(f1)
                if len(nova_pop) < self.tamanho_pop:
                    nova_pop.append(f2)

            populacao = np.array(nova_pop)
            fitnesses = np.array([self.fitness(c) for c in populacao])
            self.avaliacoes_total += len(populacao)

            self.historico_melhor.append(float(fitnesses.max()))
            self.historico_medio.append(float(fitnesses.mean()))
            self.historico_pior.append(float(fitnesses.min()))

            # Atualiza melhor global
            idx_melhor = int(fitnesses.argmax())
            valor_real = self.fitness_real(populacao[idx_melhor])
            if valor_real > self.melhor_valor:
                self.melhor_valor   = valor_real
                self.melhor_solucao = populacao[idx_melhor].copy()

            if verbose and (ger + 1) % 50 == 0:
                print(f"  Geração {ger+1:4d}/{self.geracoes} | "
                      f"Melhor: {self.historico_melhor[-1]:.1f} | "
                      f"Médio: {self.historico_medio[-1]:.1f} | "
                      f"Pior: {self.historico_pior[-1]:.1f}")

        self.tempo_execucao = (time.time() - t0) * 1000

        # Montar resultado final
        peso_final, valor_final = self.decodificar(self.melhor_solucao)
        itens_sel = [self.items[i] for i, g in enumerate(self.melhor_solucao) if g]

        return {
            'cromossomo':         self.melhor_solucao,
            'valor_total':        valor_final,
            'peso_total':         peso_final,
            'itens_selecionados': itens_sel,
            'tempo_ms':           self.tempo_execucao,
            'avaliacoes':         self.avaliacoes_total,
            'historico_melhor':   self.historico_melhor,
            'historico_medio':    self.historico_medio,
            'historico_pior':     self.historico_pior,
        }


# ═══════════════════════════════════════════════════════════════
#  BUSCA A*
# ═══════════════════════════════════════════════════════════════

@dataclass(order=True)
class No:
    """Nó da árvore de decisão para o A*"""
    neg_f:        float = field(compare=True)
    nivel:        int   = field(compare=False)
    peso:         float = field(compare=False)
    valor:        float = field(compare=False)
    selecionados: list  = field(compare=False, default_factory=list)


class BuscaAEstrela:
    """Busca A* para o Problema da Mochila — garante solução ótima"""

    def __init__(
        self,
        items: List[Item],
        capacidade: float,
        limite_nos: int = 500_000,
    ):
        self.capacidade  = capacidade
        self.limite_nos  = limite_nos
        self.n           = len(items)

        # Ordenar itens por razão valor/peso (melhora eficiência da heurística)
        self.indices_orig = sorted(range(self.n),
                                   key=lambda i: items[i].razao, reverse=True)
        self.items_ord  = [items[i] for i in self.indices_orig]
        self.items_orig = items

        # Resultados
        self.melhor_valor:  float = 0.0
        self.melhor_config: List[int] = []
        self.nos_expandidos: int = 0
        self.nos_podados:    int = 0
        self.tempo_ms:       float = 0.0

    # ── Heurística: Mochila Fracionária ──────────────────────────
    def _heuristica(self, nivel: int, peso_atual: float) -> float:
        """Calcula estimativa do valor restante máximo (heurística admissível)"""
        cap_restante = self.capacidade - peso_atual
        valor_est    = 0.0
        for i in range(nivel, self.n):
            item = self.items_ord[i]
            if item.peso <= cap_restante:
                cap_restante -= item.peso
                valor_est    += item.valor
            else:
                valor_est += item.valor * (cap_restante / item.peso)
                break
        return valor_est

    # ── Reconstrução da solução ───────────────────────────────────
    def _reconstruir(self, selecionados: List[int]) -> np.ndarray:
        """Reconstrói vetor binário na ordem original dos itens"""
        cromossomo = np.zeros(self.n, dtype=int)
        for idx_ord in selecionados:
            cromossomo[self.indices_orig[idx_ord]] = 1
        return cromossomo

    # ── Loop Principal ────────────────────────────────────────────
    def executar(self, verbose: bool = False) -> dict:
        """Executa A* e retorna solução ótima"""
        t0 = time.time()

        h0       = self._heuristica(0, 0.0)
        no_raiz  = No(neg_f=-h0, nivel=0, peso=0.0, valor=0.0, selecionados=[])
        fila: List[No] = []
        heapq.heappush(fila, no_raiz)

        self.nos_expandidos = 0
        self.nos_podados    = 0
        self.melhor_valor   = 0.0
        self.melhor_config  = []

        limite_atingido = False

        while fila:
            if self.nos_expandidos >= self.limite_nos:
                limite_atingido = True
                break

            no = heapq.heappop(fila)
            f  = -no.neg_f

            # Poda por bound
            if f <= self.melhor_valor:
                self.nos_podados += 1
                continue

            self.nos_expandidos += 1

            # Nó folha
            if no.nivel == self.n:
                if no.valor > self.melhor_valor:
                    self.melhor_valor  = no.valor
                    self.melhor_config = no.selecionados[:]
                continue

            item = self.items_ord[no.nivel]

            # ── Ramo 1: INCLUIR item ──────────────────────────────
            novo_peso = no.peso + item.peso
            if novo_peso <= self.capacidade:
                novo_valor = no.valor + item.valor
                if novo_valor > self.melhor_valor:
                    self.melhor_valor  = novo_valor
                    self.melhor_config = no.selecionados + [no.nivel]

                h1 = self._heuristica(no.nivel + 1, novo_peso)
                f1 = novo_valor + h1
                if f1 > self.melhor_valor:
                    no_incl = No(
                        neg_f=-f1,
                        nivel=no.nivel + 1,
                        peso=novo_peso,
                        valor=novo_valor,
                        selecionados=no.selecionados + [no.nivel]
                    )
                    heapq.heappush(fila, no_incl)
                else:
                    self.nos_podados += 1

            # ── Ramo 2: EXCLUIR item ──────────────────────────────
            h2 = self._heuristica(no.nivel + 1, no.peso)
            f2 = no.valor + h2
            if f2 > self.melhor_valor:
                no_excl = No(
                    neg_f=-f2,
                    nivel=no.nivel + 1,
                    peso=no.peso,
                    valor=no.valor,
                    selecionados=no.selecionados[:]
                )
                heapq.heappush(fila, no_excl)
            else:
                self.nos_podados += 1

        self.tempo_ms = (time.time() - t0) * 1000

        if limite_atingido and verbose:
            print(f"  ⚠️  Limite de nós ({self.limite_nos:,}) atingido. "
                  "Solução pode não ser ótima.")

        # Reconstruir resultado
        cromossomo  = self._reconstruir(self.melhor_config)
        peso_final  = float(np.dot(cromossomo, [it.peso  for it in self.items_orig]))
        valor_final = float(np.dot(cromossomo, [it.valor for it in self.items_orig]))
        itens_sel   = [self.items_orig[i] for i, g in enumerate(cromossomo) if g]

        return {
            'cromossomo':         cromossomo,
            'valor_total':        valor_final,
            'peso_total':         peso_final,
            'itens_selecionados': itens_sel,
            'tempo_ms':           self.tempo_ms,
            'nos_expandidos':     self.nos_expandidos,
            'nos_podados':        self.nos_podados,
            'solucao_otima':      not limite_atingido,
        }


# ═══════════════════════════════════════════════════════════════
#  HELPERS DE CONVERSÃO  (dict ↔ Item)
# ═══════════════════════════════════════════════════════════════

def dicts_para_items(dicts: list) -> List[Item]:
    """Converte lista de dicts vindos do JSON em objetos Item"""
    return [
        Item(
            id=i + 1,
            nome=d.get("name", d.get("nome", f"Item {i+1}")),
            peso=float(d.get("weight", d.get("peso", 1))),
            valor=float(d.get("value", d.get("valor", 1))),
        )
        for i, d in enumerate(dicts)
    ]


def resultado_para_json(resultado: dict, items_orig: List[Item]) -> dict:
    """
    Serializa o dict de retorno dos algoritmos para JSON-safe.
    Converte np.ndarray → list, Item → dict simples.
    """
    cromossomo = resultado["cromossomo"]
    if hasattr(cromossomo, "tolist"):
        cromossomo = cromossomo.tolist()

    return {
        "chromosome":    cromossomo,                        # lista de 0/1
        "totalValue":    float(resultado["valor_total"]),
        "totalWeight":   round(float(resultado["peso_total"]), 2),
        "elapsed":       round(float(resultado.get("tempo_ms", 0)), 2),
        # AG
        "nodesExpanded": int(resultado.get("avaliacoes",
                             resultado.get("nos_expandidos", 0))),
        # A*
        "nodesPruned":   int(resultado.get("nos_podados", 0)),
        "optimalSolution": bool(resultado.get("solucao_otima", False)),
        # Histórico de fitness (AG only)
        "history": {
            "best": [round(v, 2) for v in resultado.get("historico_melhor", [])],
            "avg":  [round(v, 2) for v in resultado.get("historico_medio",  [])],
            "worst":[round(v, 2) for v in resultado.get("historico_pior",   [])],
        } if resultado.get("historico_melhor") else None,
    }
