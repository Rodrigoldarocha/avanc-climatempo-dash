import { Link } from "react-router-dom";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { Seo } from "@/components/seo/Seo";
import { Button } from "@/components/ui/button";
import { Surface } from "@/components/ui/surface";

const faqItems = [
  {
    question: "Como funciona o painel meteorológico?",
    answer:
      "O painel reúne as principais informações de tempo em um só lugar: clima atual, previsão horária de 72h, previsão diária de 15 dias, histórico climático de 6 meses, alertas meteorológicos e locais monitorados.",
  },
  {
    question: "Quais cidades estão disponíveis?",
    answer:
      "O dashboard inclui cidades monitoradas por região, permitindo alternar entre localidades e visualizar previsão detalhada de cada cenário.",
  },
  {
    question: "Como sei se há alerta meteorológico ativo?",
    answer:
      "Os alertas de severidade alta aparecem na navegação, no painel inicial e na tela de alertas, ordenados por prioridade.",
  },
  {
    question: "Os dados são atualizados em tempo real?",
    answer:
      "O painel consulta o provedor de clima e mantém a interface atualizada ao recarregar ou ao navegar entre as seções.",
  },
  {
    question: "Posso exportar ou compartilhar dados?",
    answer:
      "Sim. A interface oferece exportação de dados e PDF, facilitando o compartilhamento de previsões e alertas.",
  },
];

export default function FaqPage() {
  return (
    <main className="page max-w-3xl">
      <Seo
        title="Perguntas frequentes"
        description="Encontre respostas rápidas sobre o painel meteorológico, alertas, cidades monitoradas e exportação de dados."
        path="/faq"
      />

      <Breadcrumbs items={[{ label: "Início", href: "/" }, { label: "Perguntas frequentes" }]} />

      <header className="mt-4">
        <p className="data-label">Ajuda</p>
        <h1 className="mt-1.5 text-2xl font-semibold sm:text-3xl">Perguntas frequentes</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          Respostas rápidas sobre a operação do painel, alertas e uso do clima no dia a dia.
        </p>
      </header>

      <Surface className="mt-6 divide-y divide-border">
        {faqItems.map((item) => (
          <article key={item.question} className="p-5">
            <h2 className="text-sm font-semibold text-foreground">{item.question}</h2>
            <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{item.answer}</p>
          </article>
        ))}
      </Surface>

      <div className="mt-6 flex flex-wrap gap-2">
        <Button asChild size="sm">
          <Link to="/">Voltar ao painel</Link>
        </Button>
        <Button asChild variant="outline" size="sm">
          <Link to="/contato">Falar com a equipe</Link>
        </Button>
      </div>
    </main>
  );
}
