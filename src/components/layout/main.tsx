export function Main({ children }: { children: React.ReactNode }) {
  return (
    <main
      id='contenido'
      tabIndex={-1}
      className='mx-auto w-full max-w-[88rem] px-4 py-6 outline-none md:px-8 md:py-8'
    >
      {children}
    </main>
  )
}
