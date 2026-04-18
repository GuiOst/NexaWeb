import { PlanType } from "../types/database";

export const plans: Array<{
  id: PlanType;
  name: string;
  priceCents: number;
  priceLabel: string;
  description: string;
  features: string[];
  highlight?: string;
}> = [
  {
    id: "soft",
    name: "Soft",
    priceCents: 300,
    priceLabel: "1 foto",
    description:
      "Entrada ideal para liberar um clique especial com acabamento limpo e entrega digital sem complicacao.",
    features: ["1 foto", "Qualidade 2K", "Pos-edicao", "Entrega digital"],
  },
  {
    id: "hard",
    name: "Hard",
    priceCents: 800,
    priceLabel: "Cada foto",
    description:
      "Plano mais equilibrado para quem quer nitidez, tratamento profissional e mais presenca visual em cada imagem.",
    features: ["1 foto", "Qualidade 4K", "Edicao profissional", "Entrega digital"],
    highlight: "Mais pedido",
  },
  {
    id: "impressao",
    name: "Impressao",
    priceCents: 1300,
    priceLabel: "Cada foto",
    description:
      "Perfeito para transformar um registro digital em lembranca fisica com acabamento premium e presenca real.",
    features: [
      "1 foto",
      "Foto fisica em papel fotografico",
      "Qualidade 4K",
      "Edicao profissional",
    ],
  },
  {
    id: "pack_10_hard",
    name: "Pack 10 Hard",
    priceCents: 6000,
    priceLabel: "10 fotos",
    description:
      "Pacote inteligente para fechar um ensaio completo com consistencia visual e um custo muito melhor por foto.",
    features: [
      "10 fotos",
      "Qualidade 4K",
      "Edicao profissional",
      "Entrega digital",
    ],
  },
  {
    id: "pack_10_impressao",
    name: "Pack 10 Impressas",
    priceCents: 11000,
    priceLabel: "10 fotos",
    description:
      "Versao mais completa para sair com um acervo digital e impresso, pronto para guardar, expor ou presentear.",
    features: [
      "10 fotos impressas",
      "Qualidade 4K",
      "Edicao profissional",
      "Entrega digital",
      "Versao fisica em papel fotografico",
    ],
  },
];

export function findPlan(planType: PlanType) {
  return plans.find((plan) => plan.id === planType) ?? plans[0];
}
