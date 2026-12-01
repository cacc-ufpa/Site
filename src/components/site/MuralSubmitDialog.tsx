import { useId, useState, type ComponentProps, type FormEvent } from "react";
import { CircleAlert, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { Rect } from "@/lib/mural-geometry";
import {
  invalidFields,
  submitContribution,
  type SubmissionField,
} from "@/lib/mural-submission";

const FIELD_CLASS =
  "rounded-none border-paper/30 bg-transparent text-paper focus-visible:ring-neon aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive";

/** A text field that turns red with an alert icon on its right when `invalid`. */
function Field({
  invalid,
  className,
  ...props
}: ComponentProps<typeof Input> & { invalid: boolean }) {
  return (
    <span className="relative">
      <Input
        aria-invalid={invalid}
        className={cn(FIELD_CLASS, invalid && "pr-9", className)}
        {...props}
      />
      {invalid && (
        <CircleAlert
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-destructive"
        />
      )}
    </span>
  );
}

/** Asks who is leaving the contribution and sends it, with its spot, for moderation. */
export function MuralSubmitDialog({
  open,
  onOpenChange,
  png,
  rect,
  onSent,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  png: Blob;
  rect: Rect;
  onSent: (result: "sent" | "simulated") => void;
}) {
  const id = useId();
  const [name, setName] = useState("");
  const [turma, setTurma] = useState("");
  const [consent, setConsent] = useState(false);
  const [invalid, setInvalid] = useState<SubmissionField[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const fields = invalidFields({ name, turma });
    setInvalid(fields);
    setError(null);
    if (fields.length > 0) return;
    setSending(true);
    try {
      onSent(await submitContribution({ name, turma, rect, png }));
    } catch {
      setError("Não deu para enviar agora. Tente de novo em alguns minutos.");
    } finally {
      setSending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-none border border-border bg-background">
        <DialogTitle className="display text-display-sm">
          Enviar para o mural
        </DialogTitle>
        <DialogDescription className="text-sm text-paper/70">
          O CACC revisa cada contribuição antes de publicá-la.
        </DialogDescription>
        <form
          onSubmit={(event) => void submit(event)}
          className="mt-2 flex flex-col gap-4"
        >
          <label className="flex flex-col gap-2 text-xs uppercase text-paper/60">
            Nome
            <Field
              invalid={invalid.includes("name")}
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setInvalid((fields) => fields.filter((f) => f !== "name"));
              }}
              maxLength={60}
              autoComplete="name"
            />
          </label>
          <label className="flex flex-col gap-2 text-xs uppercase text-paper/60">
            Ano em que entrou no curso
            <Field
              invalid={invalid.includes("turma")}
              value={turma}
              onChange={(event) => {
                setTurma(event.target.value.replace(/\D/g, "").slice(0, 4));
                setInvalid((fields) => fields.filter((f) => f !== "turma"));
              }}
              inputMode="numeric"
            />
          </label>
          <label
            htmlFor={`${id}-consent`}
            className="flex cursor-pointer items-start gap-3 text-sm"
          >
            <Checkbox
              id={`${id}-consent`}
              checked={consent}
              onCheckedChange={(value) => setConsent(value === true)}
              className="mt-0.5 rounded-none border-paper/60 data-[state=checked]:border-neon data-[state=checked]:bg-neon data-[state=checked]:text-ink"
            />
            Autorizo que meu nome, minha turma e minha contribuição fiquem
            públicos no site do CACC.
          </label>
          {error && (
            <p role="alert" className="text-sm text-coral">
              {error}
            </p>
          )}
          <Button
            type="submit"
            size="cta"
            className="w-fit self-end"
            disabled={!consent || sending}
          >
            {sending ? "Enviando…" : "Enviar"} <Send />
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
