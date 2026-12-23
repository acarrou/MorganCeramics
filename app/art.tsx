import { route } from "../lib/paths";
import { useId } from "react";

export function Logo() {
  return (
    <a href={route("/")} aria-label="Morgan Ceramics home" className="logo">
      <svg viewBox="0 0 60 72" fill="currentColor" aria-hidden="true">
        <g className="sprig">
          <path d="M28.8 26.7C26 19.5 20.7 13.7 14.9 10L13.9 11.1C20.2 16.3 23.9 21.1 26.3 26.3Z" />
          <path d="M17.4 12.5C11.1 12.5 6.5 8.6 4.9 3.4C11.4 3.9 15.7 6.7 17.4 12.5ZM21.3 16.9C16.2 15.7 15.1 13.6 6.1 16.1C9.7 20.6 17.4 20.8 21.3 16.9ZM23.7 18.5C19.1 13.7 19.5 7.5 22.9 2.8C26.6 7.4 26.9 13 23.7 18.5Z" />
          <path d="M30 27C31.4 21.3 34.4 17.4 39 14.1L40.1 15.6C35.6 19.5 34.6 21.7 32.6 26.1ZM34.2 21.5C42.8 18 48.2 20.4 55.6 18.2C52.1 23.5 43.8 26.5 34.2 21.5Z" />
          <path
            fill="var(--petal)"
            fillRule="evenodd"
            d="M42.1 4C42.4.1 48.5.3 48 5C51.6 2.2 55.5 7.2 51.2 9.1C56.8 10.1 54.7 16.1 49.3 13.9C50 18.5 43.8 19 43.1 15.1C40.4 19.1 35.9 15.9 37.8 12.4C33.1 13 32.3 6.9 37.4 7.4C34.7 3.7 39.4.7 42.1 4ZM41.5 9.1C40.8 12.9 46.4 13.6 46.8 10C47.2 6.2 42 5.7 41.5 9.1Z"
          />
        </g>
        <path
          fillRule="evenodd"
          d="M16 26.4C20 23.2 25.3 29.4 29.6 29.5C34.5 29.6 39.6 23.3 44.2 26.2C40.5 31.1 39.7 33.4 42.9 37C47.4 41.9 52.1 45.4 52.1 53.4C52.1 61.8 46.8 67 41 69.8C36.3 71.2 22.5 71.4 18.8 69.7C12.1 66 7.3 60.5 7.6 52.5C7.9 45.6 13 40.7 17 36.7C20.2 33.6 19.8 30.8 16 26.4ZM29.8 43.9C25 43.6 21.2 47.7 21.3 52.6C21.3 57.3 25.1 60.3 30.1 60.5C34.5 60.7 38.5 57.1 38.4 52.2C38.3 47.4 34.4 44 29.8 43.9ZM21.5 30.9C25.7 36.4 34.5 36.5 38.1 30.7C31.1 33.9 28.1 33.8 21.5 30.9ZM27.6 38C14.8 37.8 8.9 54.9 20.8 62.3C13.2 53.8 16.9 41.7 27.6 38ZM34.1 66.6C46.5 65.5 50.6 49.4 39.8 42.3C46.4 51.1 44.1 61.6 34.1 66.6Z"
        />
      </svg>
      <span>
        Morgan<small>Ceramics</small>
      </span>
    </a>
  );
}
export function Seal() {
  const unique = useId().replaceAll(":", "");
  return (
    <svg className="seal" viewBox="0 0 120 120" fill="none" aria-hidden="true">
      <defs>
        <path id={unique + "top"} d="M16 60 A44 44 0 0 1 104 60" />
        <path id={unique + "bottom"} d="M8 60 A52 52 0 0 0 112 60" />
      </defs>
      <g className="seal-type" fill="currentColor">
        <text textAnchor="middle">
          <textPath href={"#" + unique + "top"} startOffset="50%">
            SMALL BATCH
          </textPath>
        </text>
        <text textAnchor="middle">
          <textPath href={"#" + unique + "bottom"} startOffset="50%">
            MADE BY HAND
          </textPath>
        </text>
        <path d="M12 55Q13 60 17 60Q13 60 12 65Q11 60 7 60Q11 60 12 55M108 55Q109 60 113 60Q109 60 108 65Q107 60 103 60Q107 60 108 55" />
      </g>
      <g
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M45 43C50 40 55 47 60 47S70 40 75 43Q68 52 75 57C94 73 79 91 69 91H51C40 91 27 73 45 57Q52 51 45 43Z" />
        <path d="M50 48Q60 55 70 48M60 63a9 9 0 1 0 0.1 0M41 76Q39 63 55 59M80 69Q83 83 67 86" />
        <g className="seal-rays">
          <path d="M60 39L60 28M49 41L44 33M71 41L76 33M40 48L33 44M80 48L87 44" />
        </g>
      </g>
    </svg>
  );
}
export function Glints() {
  return (
    <svg
      className="glints"
      width="36"
      height="35"
      viewBox="0 0 36 35"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
    >
      <path d="M4 15L6 4M12 20L23 8M17 28L31 24" />
    </svg>
  );
}
