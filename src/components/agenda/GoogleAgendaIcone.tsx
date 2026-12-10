/** Ícone do Google Agenda (desenho próprio, sem carregar imagem externa). */
export function GoogleAgendaIcone({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <path d="M17.5 6.5h-11v11h11z" fill="#fff" />
      <path d="M17.5 22 22 17.5h-4.5z" fill="#EA4335" />
      <path d="M22 6.5h-4.5v11H22z" fill="#FBBC04" />
      <path d="M17.5 17.5h-11V22h11z" fill="#34A853" />
      <path d="M2 17.5v3A1.5 1.5 0 0 0 3.5 22h3v-4.5z" fill="#188038" />
      <path d="M22 6.5v-3A1.5 1.5 0 0 0 20.5 2h-3v4.5z" fill="#1967D2" />
      <path d="M17.5 2h-14A1.5 1.5 0 0 0 2 3.5v14h4.5v-11h11z" fill="#4285F4" />
      <path d="M9.1 14.9c-.4-.3-.7-.7-.9-1.2l.9-.4c.1.3.2.6.5.7.2.2.5.3.8.3s.6-.1.8-.3c.2-.2.3-.4.3-.7s-.1-.5-.4-.7c-.2-.2-.5-.3-.9-.3h-.5v-.9h.5c.3 0 .5-.1.7-.2.2-.2.3-.4.3-.6s-.1-.4-.3-.6c-.2-.1-.4-.2-.6-.2-.3 0-.5.1-.6.2-.2.1-.3.3-.4.5l-.9-.4c.1-.3.3-.6.7-.9.3-.2.8-.4 1.3-.4.4 0 .7.1 1 .2.3.2.5.4.7.6.2.3.3.6.3.9s-.1.6-.2.8c-.2.2-.4.4-.6.5v.1c.3.1.6.3.8.6.2.3.3.6.3.9s-.1.7-.3 1-.4.5-.8.7c-.3.2-.7.2-1.1.2-.5 0-.9-.1-1.4-.4zm5.5-4.6-1 .7-.5-.8 1.8-1.3h.7v6.1h-1z" fill="#4285F4" />
    </svg>
  );
}
