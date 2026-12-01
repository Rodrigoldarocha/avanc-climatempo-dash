import { FormEvent, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { Seo } from "@/components/seo/Seo";
import { validateContactForm, type ContactFormValues } from "@/lib/contact";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Surface } from "@/components/ui/surface";
import { ArrowRight, CheckCircle2, Mail } from "lucide-react";

const initialForm: ContactFormValues = { name: "", email: "", message: "" };

export default function ContactPage() {
  const [form, setForm] = useState<ContactFormValues>(initialForm);
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");
  const navigate = useNavigate();

  const errors = useMemo(() => validateContactForm(form), [form]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const nextErrors = validateContactForm(form);
    if (Object.keys(nextErrors).length > 0) {
      setStatus("error");
      return;
    }

    setStatus("success");
    setForm(initialForm);
    navigate("/obrigado");
  };

  return (
    <main className="page max-w-4xl">
      <Seo
        title="Contato"
        description="Entre em contato com a equipe do Grupo Avanço para dúvidas, sugestões e informações sobre o painel meteorológico."
        path="/contato"
      />

      <Breadcrumbs items={[{ label: "Início", href: "/" }, { label: "Contato" }]} />

      <header className="mt-4 max-w-2xl">
        <p className="data-label">Grupo Avanço</p>
        <h1 className="mt-1.5 text-2xl font-semibold sm:text-3xl">Contato</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Dúvidas sobre previsões, alertas ou uso do painel? Envie uma mensagem e retornamos em
          horário comercial.
        </p>
      </header>

      <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_1.2fr]">
        <Surface className="flex flex-col gap-4 p-5">
          <div className="flex items-start gap-2.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-surface-2 text-primary">
              <Mail className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="data-label">E-mail</p>
              <a
                href="mailto:atendimento@grupoavanco.com.br"
                className="mt-0.5 block break-all text-sm font-medium hover:text-primary"
              >
                atendimento@grupoavanco.com.br
              </a>
            </div>
          </div>

          <dl className="border-t border-border pt-4 text-sm">
            <dt className="data-label">Atendimento</dt>
            <dd className="mt-0.5 text-muted-foreground">Segunda a sexta, das 8h às 18h</dd>
          </dl>

          <div className="mt-auto border-t border-border pt-4">
            <Button asChild variant="ghost" size="sm" className="-ml-2 gap-1.5 text-primary">
              <Link to="/faq">
                Ver perguntas frequentes
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </Surface>

        <Surface className="p-5 sm:p-6">
          <form className="space-y-4" onSubmit={handleSubmit} noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="name">Nome</Label>
              <Input
                id="name"
                value={form.name}
                onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                placeholder="Seu nome"
                maxLength={80}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? "name-error" : undefined}
              />
              {errors.name && (
                <p id="name-error" className="text-xs text-destructive">
                  {errors.name}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="email">E-mail</Label>
              <Input
                id="email"
                type="email"
                value={form.email}
                onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
                placeholder="seu@email.com"
                maxLength={120}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? "email-error" : undefined}
              />
              {errors.email && (
                <p id="email-error" className="text-xs text-destructive">
                  {errors.email}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="message">Mensagem</Label>
              <textarea
                id="message"
                value={form.message}
                onChange={(event) => setForm((current) => ({ ...current, message: event.target.value }))}
                className="min-h-[140px] w-full rounded-sm border border-input bg-surface-2 px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-primary aria-[invalid=true]:border-destructive"
                placeholder="Descreva sua dúvida, sugestão ou pedido"
                maxLength={500}
                aria-invalid={Boolean(errors.message)}
                aria-describedby={errors.message ? "message-error" : undefined}
              />
              {errors.message && (
                <p id="message-error" className="text-xs text-destructive">
                  {errors.message}
                </p>
              )}
            </div>

            {status === "error" && Object.keys(errors).length > 0 && (
              <p
                role="alert"
                className="rounded-sm border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
              >
                Corrija os campos destacados antes de enviar.
              </p>
            )}

            {status === "success" && (
              <p
                role="status"
                className="flex items-center gap-2 rounded-sm border border-data-ok/40 bg-data-ok/10 px-3 py-2 text-sm text-data-ok"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Mensagem enviada. Nossa equipe responderá em breve.
              </p>
            )}

            <Button type="submit" className="w-full">
              Enviar mensagem
            </Button>
          </form>
        </Surface>
      </div>
    </main>
  );
}
