export default function AuthLayout({ children }) {
  return (
    <div className="min-h-screen animated-bg flex items-center justify-center p-4">
      <div className="absolute top-20 left-1/4 w-72 h-72 bg-[#da291c]/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-20 right-1/4 w-96 h-96 bg-[#b01e0a]/10 rounded-full blur-3xl pointer-events-none" />
      {children}
    </div>
  );
}
