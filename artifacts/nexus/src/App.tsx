import React from "react";
import { Button } from "@/components/ui/button";

function App() {
  return (
    <div className="min-h-[100dvh] w-full flex flex-col items-center justify-center bg-background text-foreground relative overflow-hidden">
      
      {/* Decorative ambient background glows */}
      <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-primary/20 rounded-full blur-[120px] pointer-events-none -translate-x-1/2 -translate-y-1/2 mix-blend-screen" />
      <div className="absolute bottom-1/4 right-1/4 w-[600px] h-[600px] bg-indigo-500/10 rounded-full blur-[150px] pointer-events-none translate-x-1/2 translate-y-1/2 mix-blend-screen" />
      
      {/* Grid pattern overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] pointer-events-none" />

      <main className="z-10 flex flex-col items-center justify-center max-w-4xl px-6 text-center space-y-12">
        
        {/* Logotype */}
        <div className="space-y-4">
          <div className="inline-flex items-center justify-center p-2 bg-secondary/50 rounded-2xl mb-4 border border-border/50 backdrop-blur-sm">
            <div className="w-8 h-8 bg-primary rounded-xl flex items-center justify-center mr-3 shadow-lg shadow-primary/20">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2L2 7l10 5 10-5-10-5z" />
                <path d="M2 17l10 5 10-5" />
                <path d="M2 12l10 5 10-5" />
              </svg>
            </div>
            <span className="font-bold tracking-widest uppercase text-xs mr-2 text-foreground/80">
              Nexus Platform
            </span>
          </div>
          
          <h1 className="text-6xl md:text-8xl font-extrabold tracking-tight">
            NEXUS
          </h1>
          
          <p className="text-xl md:text-2xl text-muted-foreground font-medium max-w-2xl mx-auto leading-relaxed">
            The beautifully engineered cockpit for your workflows. Clarity and speed for professionals who demand more.
          </p>
        </div>

        {/* Call to actions */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 w-full pt-8">
          <Button 
            variant="outline" 
            size="lg" 
            className="w-full sm:w-auto h-14 px-8 text-base font-semibold border-border/50 bg-background/50 backdrop-blur-sm hover:bg-secondary transition-all"
            onClick={() => console.log('Sign In clicked')}
          >
            Sign In
          </Button>
          
          <Button 
            variant="default" 
            size="lg" 
            className="w-full sm:w-auto h-14 px-10 text-base font-bold shadow-xl shadow-primary/25 hover:scale-105 hover:shadow-primary/40 transition-all duration-300"
            onClick={() => console.log('Trial clicked')}
          >
            Start 3-Day Free Trial
          </Button>

          <Button 
            variant="ghost" 
            size="lg" 
            className="w-full sm:w-auto h-14 px-8 text-base font-semibold hover:bg-secondary/80 transition-all"
            onClick={() => console.log('Login clicked')}
          >
            Login
          </Button>
        </div>
        
      </main>
      
      {/* Subtle footer */}
      <footer className="absolute bottom-8 text-sm text-muted-foreground/60 font-medium">
        Engineered for obsession.
      </footer>
      
    </div>
  );
}

export default App;
