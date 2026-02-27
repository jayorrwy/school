import { useNavigate } from "react-router-dom";

const apps = [
  {
    key: "writing",
    title: "Writing Whiteboard",
    emoji: "✏️",
    description: "Have-a-Go prompts, Report & Explanation writing, Sentence Builder, Word Banks",
    gradient: "from-[#1E1B4B] to-[#3730A3]",
    shadow: "shadow-[0_8px_40px_rgba(30,27,75,0.4)]",
    path: "/writing",
  },
  {
    key: "flash",
    title: "Flash & Recall",
    emoji: "⭐",
    description: "Timed flashcards for P3 & P4 common words with sentences and scoring",
    gradient: "from-[#667eea] to-[#764ba2]",
    shadow: "shadow-[0_8px_40px_rgba(118,75,162,0.4)]",
    path: "/flash-recall",
  },
  {
    key: "spelling",
    title: "Spelling Wall",
    emoji: "📚",
    description: "Look & Learn, Dictation, Test, Build the Word, Spot the Mistake and more",
    gradient: "from-[#7C3AED] to-[#0F0A2E]",
    shadow: "shadow-[0_8px_40px_rgba(124,58,237,0.4)]",
    path: "/spelling-wall",
  },
];

const Index = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Hero Header */}
      <header className="relative overflow-hidden bg-gradient-to-br from-navy to-[#3730A3] py-10 px-6">
        {/* Decorative blobs */}
        <div className="absolute -top-10 -left-10 w-40 h-40 rounded-full bg-lavender/20 animate-float" />
        <div className="absolute -bottom-8 right-[10%] w-32 h-32 rounded-full bg-app-yellow/15 animate-float" style={{ animationDelay: "2s" }} />
        <div className="absolute top-[30%] -right-5 w-24 h-24 rounded-full bg-teal/15 animate-float" style={{ animationDelay: "4s" }} />

        <div className="relative z-10 max-w-5xl mx-auto text-center">
          <h1 className="font-display text-5xl md:text-6xl text-primary-foreground drop-shadow-lg mb-3">
            🎓 P4 Teaching Hub
          </h1>
          <p className="font-body text-lg md:text-xl text-lavender font-semibold">
            Ashpark Primary School · Interactive Whiteboard Tools
          </p>
        </div>
      </header>

      {/* App Cards */}
      <main className="flex-1 max-w-5xl mx-auto w-full px-6 py-10">
        <div className="grid md:grid-cols-3 gap-8">
          {apps.map((app, i) => (
            <button
              key={app.key}
              onClick={() => navigate(app.path)}
              className={`group relative rounded-3xl bg-gradient-to-br ${app.gradient} ${app.shadow} p-8 text-left transition-all duration-300 hover:scale-[1.03] hover:shadow-2xl animate-fade-in`}
              style={{ animationDelay: `${i * 0.12}s`, animationFillMode: "both" }}
            >
              {/* Glow circle */}
              <div className="absolute -top-6 -right-6 w-24 h-24 rounded-full bg-white/5 group-hover:bg-white/10 transition-colors" />
              <div className="absolute -bottom-4 -left-4 w-16 h-16 rounded-full bg-white/5 group-hover:bg-white/10 transition-colors" />

              <div className="relative z-10">
                <span className="text-5xl block mb-4">{app.emoji}</span>
                <h2 className="font-display text-2xl text-primary-foreground mb-2">{app.title}</h2>
                <p className="font-body text-sm text-primary-foreground/70 font-semibold leading-relaxed">
                  {app.description}
                </p>

                <div className="mt-6 inline-flex items-center gap-2 bg-white/15 rounded-full px-4 py-2 font-display text-sm text-primary-foreground group-hover:bg-white/25 transition-colors">
                  Open →
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* Quick info bar */}
        <div className="mt-12 flex flex-wrap justify-center gap-4">
          {[
            { emoji: "📅", label: new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) },
            { emoji: "🖥️", label: "Whiteboard Optimised" },
            { emoji: "👆", label: "Touch Friendly" },
          ].map((item) => (
            <span
              key={item.label}
              className="inline-flex items-center gap-2 bg-secondary rounded-full px-5 py-2.5 font-body text-sm font-bold text-muted-foreground"
            >
              <span>{item.emoji}</span> {item.label}
            </span>
          ))}
        </div>
      </main>
    </div>
  );
};

export default Index;
