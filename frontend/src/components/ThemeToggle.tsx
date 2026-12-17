/*
 * From Uiverse.io by FColombati - https://uiverse.io/FColombati/swift-bird-71
 * MIT License, Copyright (c) FColombati (Francesco Colombati)
 */
import { useId } from 'react'
import { toggleTheme } from '../lib/theme'
import './theme-toggle.css'

const MOON = 'M9.8815 1.36438L9.88141 1.36429C9.70639 1.18942 9.48342 1.07041 9.24073 1.02235C8.99803 0.974286 8.74653 0.999323 8.51808 1.09429L8.51753 1.09452C4.54484 2.75146 1.75 6.6732 1.75 11.25C1.75 17.3262 6.67489 22.25 12.75 22.25C14.9217 22.2501 17.0448 21.6075 18.852 20.4032C20.6591 19.1989 22.0695 17.4868 22.9055 15.4825L22.9058 15.4818C23.0007 15.2532 23.0256 15.0015 22.9774 14.7587C22.9291 14.5159 22.8099 14.2929 22.6348 14.118C22.4597 13.9431 22.2366 13.8241 21.9937 13.7761C21.7509 13.7281 21.4993 13.7533 21.2708 13.8484L21.2707 13.8485C20.2346 14.2801 19.1231 14.5016 18.0007 14.5H18C15.7457 14.5 13.5837 13.6045 11.9896 12.0104C10.3955 10.4163 9.5 8.25433 9.5 5.99999L9.5 5.99927C9.49838 4.8769 9.71983 3.76541 10.1515 2.72938C10.2468 2.50072 10.2721 2.24888 10.224 2.00584C10.1759 1.76281 10.0567 1.53954 9.8815 1.36438Z'
const MOON_INNER = 'M9.528 1.71799C9.63312 1.82308 9.70465 1.95704 9.73349 2.10286C9.76234 2.24868 9.7472 2.39979 9.69 2.53699C9.23282 3.6342 8.99828 4.81134 9 5.99999C9 8.38694 9.94821 10.6761 11.636 12.3639C13.3239 14.0518 15.6131 15 18 15C19.1886 15.0017 20.3658 14.7672 21.463 14.31C21.6001 14.2529 21.7511 14.2378 21.8968 14.2666C22.0425 14.2954 22.1763 14.3668 22.2814 14.4717C22.3865 14.5767 22.458 14.7105 22.487 14.8562C22.5159 15.0018 22.501 15.1528 22.444 15.29C21.646 17.2032 20.2997 18.8376 18.5747 19.9871C16.8496 21.1367 14.823 21.7501 12.75 21.75C6.951 21.75 2.25 17.05 2.25 11.25C2.25 6.88199 4.917 3.13799 8.71 1.55599C8.84707 1.49901 8.99797 1.48399 9.14359 1.51282C9.28921 1.54166 9.42299 1.61307 9.528 1.71799Z'
const ALPHA = '0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0'
const WHITE = '0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 1 0'

// Niente stato React: l'aspetto segue <html data-theme> via CSS, così più pulsanti restano allineati.
export default function ThemeToggle({ className = '' }: { className?: string }) {
  const uid = useId().replace(/\W/g, '') // ID dei filtri SVG unici: il pulsante può comparire due volte nella pagina
  const id = (n: string) => `tt-${n}-${uid}`
  const url = (n: string) => `url(#${id(n)})`
  return (
    <span className={`block w-fit shrink-0 ${className}`}>
      <button type="button" onClick={toggleTheme} className="tt" aria-label="Cambia tema chiaro o scuro" title="Tema chiaro / scuro">
        <span className="tt-socket"><span className="tt-socket-shadow" /></span>
        <span className="tt-face">
          <span className="tt-face-shadow" />
          <span className="tt-face-glowdrop" />
          <span className="tt-face-plate" />
          <span className="tt-face-shine"><span className="tt-face-shine-shadow" /></span>
          <span className="tt-face-glows"><span /></span>
          <svg className="tt-svg-glow" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path className="tt-glow-path" d={MOON} /></svg>
          <svg className="tt-trail-holder" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path className="tt-trail" d={MOON} stroke="#2CC6FE" strokeLinecap="round" /></svg>
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <defs>
              <filter id={id('inner-shadow')} filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
                <feFlood floodOpacity="0" result="bg" />
                <feBlend mode="normal" in="SourceGraphic" in2="bg" result="shape" />
                <feColorMatrix in="SourceAlpha" type="matrix" values={ALPHA} result="hardAlpha" />
                <feOffset dx="0.4" dy="0.5" />
                <feGaussianBlur stdDeviation="0.1" />
                <feComposite in2="hardAlpha" operator="arithmetic" k2="-1" k3="1" />
                <feColorMatrix type="matrix" values={WHITE} />
                <feBlend mode="normal" in2="shape" result="inner1" />
                <feColorMatrix in="SourceAlpha" type="matrix" values={ALPHA} result="hardAlpha" />
                <feOffset dx="0.3" dy="-0.5" />
                <feGaussianBlur stdDeviation="0.1" />
                <feComposite in2="hardAlpha" operator="arithmetic" k2="-1" k3="1" />
                <feColorMatrix type="matrix" values={WHITE} />
                <feBlend mode="normal" in2="inner1" />
              </filter>
              <linearGradient id={id('fade-gradient')} x1="0%" y1="0%" x2="100%" y2="0%" gradientTransform="rotate(45)" gradientUnits="userSpaceOnUse">
                <stop offset="0.45" stopColor="white" stopOpacity="0" />
                <stop offset="0.75" stopColor="white" stopOpacity="0.75" />
                <stop offset="0.95" stopColor="white" stopOpacity="0.5" />
                <stop offset="1" stopColor="white" stopOpacity="0.35" />
              </linearGradient>
              <linearGradient id={id('inner-fade-gradient')} x1="0%" y1="0%" x2="100%" y2="0%" gradientTransform="rotate(45)" gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor="transparent" stopOpacity="0" />
                <stop offset="0.75" stopColor="white" stopOpacity="1" />
              </linearGradient>
              <mask id={id('fade')}><rect width="100%" height="100%" fill={url('fade-gradient')} /></mask>
              <mask id={id('inner-fade')}><rect width="100%" height="100%" fill={url('inner-fade-gradient')} /></mask>
              <filter id={id('outer-shadow')} filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
                <feFlood floodOpacity="0" result="bg" />
                <feColorMatrix in="SourceAlpha" type="matrix" values={ALPHA} result="hardAlpha" />
                <feOffset dy="0.5" dx="-0.05" />
                <feGaussianBlur stdDeviation="0.25" />
                <feComposite in2="hardAlpha" operator="out" />
                <feColorMatrix type="matrix" values={WHITE} />
                <feBlend mode="normal" in2="bg" result="drop" />
                <feBlend mode="normal" in="SourceGraphic" in2="drop" />
              </filter>
            </defs>
            <g>
              <path className="tt-outline" d={MOON} fill="black" strokeWidth="2" />
              <path mask={url('fade')} filter={url('outer-shadow')} d={MOON} fill="black" stroke="black" strokeWidth="2" />
            </g>
            <g>
              <path className="tt-inner-face" fillRule="evenodd" clipRule="evenodd" d={MOON_INNER} />
              <path className="tt-inner-bg" mask={url('inner-fade')} fillRule="evenodd" clipRule="evenodd" d={MOON_INNER} />
              <g filter={url('inner-shadow')} mask={url('fade')}><path fillRule="evenodd" clipRule="evenodd" d={MOON_INNER} fill="hsl(0 0% 10% / .01)" /></g>
            </g>
          </svg>
        </span>
      </button>
    </span>
  )
}
