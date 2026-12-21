import React from "react";
import { CanvasSlide } from "../types";
import { loadFontsFor } from "../fonts";
import ElementView from "./ElementView";
import { fillCss } from "./units";
import "./deck.scss";

export const fontsOf = (slide: CanvasSlide) =>
  slide.elements.flatMap((e) => ("style" in e && e.style ? [e.style.fontFamily] : []));

/** Read-only slide: thumbnails, preview, recording. */
const CanvasSlideView = ({ slide, editor }: { slide: CanvasSlide; editor?: boolean }) => {
  React.useEffect(() => {
    loadFontsFor(fontsOf(slide));
  }, [slide]);
  return (
    <div className="dk-slide" style={{ background: fillCss(slide.background) }}>
      {slide.elements.map((el) => (
        <ElementView key={el.id} el={el} editor={editor} />
      ))}
    </div>
  );
};

export default React.memo(CanvasSlideView);
