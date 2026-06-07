import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-background via-background to-secondary/30 px-4">
      {/* Hero */}
      <div className="text-center max-w-2xl space-y-6">
        {/* Logo / Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-medium tracking-wide border border-primary/20 mb-2">
          ⚖️ AI-Powered Legal Assistant
        </div>

        <h1 className="text-5xl sm:text-6xl font-bold tracking-tight text-foreground leading-tight">
          Vakil{" "}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-primary/60">
            AI
          </span>
        </h1>

        <p className="text-lg sm:text-xl text-muted-foreground max-w-lg mx-auto leading-relaxed">
          Get instant, AI-powered answers to your Indian law questions —
          backed by IPC, CrPC, Consumer Protection Act, and more.
        </p>

        {/* CTA */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-4">
          <Link
            href="/chat"
            className="inline-flex items-center justify-center gap-2 bg-primary text-primary-foreground px-8 py-3.5 rounded-xl font-medium shadow-lg hover:bg-primary/90 transition-all hover:shadow-xl hover:-translate-y-0.5 text-base"
          >
            Start Consultation →
          </Link>
        </div>

        {/* Tech Pills */}
        <div className="flex flex-wrap justify-center gap-2 pt-6">
          {["Gemini 2.5 Flash", "RAG Pipeline", "Supabase Vector DB", "Next.js"].map(
            (tech) => (
              <span
                key={tech}
                className="px-3 py-1 text-xs rounded-full bg-muted text-muted-foreground border"
              >
                {tech}
              </span>
            )
          )}
        </div>
      </div>

      {/* Footer */}
      <footer className="absolute bottom-6 text-xs text-muted-foreground">
        Built by Shivam Chandekar &middot; Not a substitute for professional legal advice
      </footer>
    </div>
  );
}
