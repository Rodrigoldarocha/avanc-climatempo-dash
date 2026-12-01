import { Link } from "react-router-dom";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { Seo } from "@/components/seo/Seo";
import { Button } from "@/components/ui/button";
import { Surface } from "@/components/ui/surface";

const sections = [
  {
    title: "1. Informações coletadas",
    body: "Podemos coletar dados como nome, e-mail, assunto e mensagem enviados por meio do formulário de contato, além de informações técnicas necessárias para melhorar a experiência de uso da plataforma.",
  },
  {
    title: "2. Uso das informações",
    body: "Os dados são utilizados para responder solicitações, melhorar o atendimento, reforçar a qualidade do serviço e otimizar a experiência de navegação e monitoramento meteorológico.",
  },
  {
    title: "3. Armazenamento e segurança",
    body: "As informações são armazenadas em ambientes seguros e acessíveis apenas por pessoas autorizadas, seguindo boas práticas de proteção e confidencialidade.",
  },
  {
    title: "4. Cookies e tecnologias",
    body: "O site pode utilizar tecnologias de navegação para lembrar preferências visuais e melhorar o desempenho. O uso pode variar conforme o navegador e as configurações do usuário.",
  },
  {
    title: "5. Direitos do usuário",
    body: "O titular dos dados pode solicitar acesso, correção, exclusão ou esclarecimentos sobre o tratamento das informações, conforme a legislação aplicável.",
  },
];

export default function PrivacyPolicyPage() {
  return (
    <main className="page max-w-3xl">
      <Seo
        title="Política de privacidade"
        description="Conheça como o Grupo Avanço coleta, usa e protege as informações do painel meteorológico e do contato comercial."
        path="/politica-de-privacidade"
      />

      <Breadcrumbs items={[{ label: "Início", href: "/" }, { label: "Política de privacidade" }]} />

      <header className="mt-4">
        <p className="data-label">Legal</p>
        <h1 className="mt-1.5 text-2xl font-semibold sm:text-3xl">Política de privacidade</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Como as informações capturadas no painel meteorológico e nos formulários de contato são
          coletadas, tratadas e protegidas.
        </p>
      </header>

      <Surface className="mt-6 divide-y divide-border">
        {sections.map((section) => (
          <section key={section.title} className="p-5">
            <h2 className="text-sm font-semibold text-foreground">{section.title}</h2>
            <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{section.body}</p>
          </section>
        ))}
      </Surface>

      <div className="mt-6 flex flex-wrap gap-2">
        <Button asChild size="sm">
          <Link to="/">Voltar ao painel</Link>
        </Button>
        <Button asChild variant="outline" size="sm">
          <Link to="/contato">Entre em contato</Link>
        </Button>
      </div>
    </main>
  );
}
