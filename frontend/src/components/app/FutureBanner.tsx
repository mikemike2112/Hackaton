// Banner "Il tuo futuro è la nostra impresa" (testo del design Figma) senza l'immagine originale, che conteneva un marchio reale
export function FutureBanner({ wide }: { wide?: boolean }) {
  return (
    <div className={`relative flex aspect-[3/2] w-full items-end overflow-hidden rounded-[20px] bg-[url(/figma/wallpaper.jpg)] bg-cover bg-center p-6 shadow-lg ${wide ? 'md:aspect-[4/1]' : ''}`}>
      <img src="/figma/nav-boosts.png" alt="" className="absolute right-4 top-4 w-24 opacity-90 invert" />
      <p className="display text-3xl leading-tight text-white sm:text-4xl">Il tuo futuro è la nostra impresa</p>
    </div>
  )
}
