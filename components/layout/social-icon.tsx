const PATHS: Record<string, string> = {
  telegram: "M21.9 4.3 18.7 19.4c-.2 1.1-.9 1.3-1.8.8l-4.9-3.6-2.4 2.3c-.3.3-.5.5-1 .5l.4-5 9.1-8.2c.4-.4-.1-.6-.6-.2L6.2 13.1l-4.8-1.5c-1-.3-1.1-1 .2-1.5l18.9-7.3c.9-.3 1.6.2 1.4 1.5Z",
  facebook: "M13.7 22v-8.6h2.9l.5-3.6h-3.4V7.6c0-1 .3-1.7 1.7-1.7H17V2.7c-.3 0-1.4-.2-2.6-.2-2.7 0-4.5 1.6-4.5 4.6v2.7H7v3.6h2.9V22h3.8Z",
  linkedin: "M4.7 3a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4ZM2.8 9h3.8v12H2.8V9Zm6.2 0h3.6v1.7c.6-1 1.8-2 3.7-2 3.9 0 4.6 2.5 4.6 5.8V21h-3.8v-5.8c0-1.4 0-3.2-1.9-3.2s-2.3 1.5-2.3 3.1V21H9V9Z",
  youtube: "M22.5 7.2a2.8 2.8 0 0 0-2-2C18.8 4.8 12 4.8 12 4.8s-6.8 0-8.5.4a2.8 2.8 0 0 0-2 2C1 8.9 1 12 1 12s0 3.1.5 4.8a2.8 2.8 0 0 0 2 2c1.7.4 8.5.4 8.5.4s6.8 0 8.5-.4a2.8 2.8 0 0 0 2-2c.5-1.7.5-4.8.5-4.8s0-3.1-.5-4.8ZM9.8 15.3V8.7l5.7 3.3-5.7 3.3Z",
  x: "M17.7 3h3.1l-6.8 7.8L22 21h-6.3l-4.9-6.4L5.2 21H2.1l7.3-8.3L1.7 3h6.4l4.4 5.9L17.7 3Zm-1.1 16.1h1.7L7.2 4.8H5.3l11.3 14.3Z",
};

export function SocialIcon({ name }: { name: string }) {
  if (name === "instagram") {
    return (
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.2" cy="6.8" r="0.6" fill="currentColor" />
      </svg>
    );
  }
  return PATHS[name] ? <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden><path d={PATHS[name]} /></svg> : null;
}
