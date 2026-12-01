import { Link, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { Seo } from "@/components/seo/Seo";
import { Button } from "@/components/ui/button";
import { Surface } from "@/components/ui/surface";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-4">
      <Seo
        title="Página não encontrada"
        description="A página solicitada não foi encontrada no painel do Grupo Avanço."
        path={location.pathname}
      />

      <Surface className="w-full max-w-md p-6 text-center sm:p-8">
        <p className="data-label justify-center">Erro 404</p>
        <h1 className="mt-2 text-2xl font-semibold">Página não encontrada</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          A rota <span className="break-all font-medium text-foreground">{location.pathname}</span>{" "}
          não existe ou foi movida.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button asChild size="sm">
            <Link to="/">Voltar para o início</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link to="/contato">Falar com a equipe</Link>
          </Button>
        </div>
      </Surface>
    </main>
  );
};

export default NotFound;
