export function Footer() {
  return (
    <footer className="fixed bottom-0 left-0 right-0 z-50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-t">
      <div className="container flex h-12 items-center justify-center">
        <p className="text-xs text-muted-foreground select-none pointer-events-none">
          Developed by{" "}
          <span className="font-semibold text-foreground">ihbm.dev</span>
        </p>
      </div>
    </footer>
  );
}
