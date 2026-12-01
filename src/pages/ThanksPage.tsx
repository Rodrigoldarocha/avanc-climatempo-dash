import { Link } from "react-router-dom";
import { Seo } from "@/components/seo/Seo";
import { Button } from "@/components/ui/button";
import { Surface } from "@/components/ui/surface";
import { CheckCircle2 } from "lucide-react";

export default function ThanksPage() {
  return (
    <main className="page flex min-h-[70vh] max-w-xl items-center justify-center">
      <Seo
        title="Obrigado"
        description="Mensagem enviada com sucesso. Agradecemos o contato e retornaremos em breve."
        path="/obrigado"
      />

      <Surface className="w-full p-6 text-center sm:p-8">
        <span className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-data-ok/10 text-data-ok">
          <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-xl font-semibold sm:text-2xl">Obrigado pelo contato</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Sua mensagem foi recebida. Nossa equipe entrará em contato em breve.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button asChild size="sm">
            <Link to="/">Voltar ao início</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link to="/faq">Ver FAQ</Link>
          </Button>
        </div>
      </Surface>
    </main>
  );
}
