// =============================================================================
// 24-Frame Warm Golden Film Light-Leak Generator (macOS JXA / AppKit)
// =============================================================================
// Renders ll_00.png .. ll_23.png on pure black background for FFmpeg screen
// blending in `format=gbrp` (zero magenta tint bug!).
//
// Usage:
//   osascript -l JavaScript generate_lightleak.js <out_dir> [scale]
//     scale = 1.0 -> 1280x720 (Stage 1 preview)
//     scale = 3.0 -> 3840x2160 (Stage 2 native 4K UHD)
// =============================================================================

ObjC.import("AppKit");
ObjC.import("CoreGraphics");
ObjC.import("Foundation");

function rgba(r, g, b, a) {
  return $.NSColor.colorWithSRGBRedGreenBlueAlpha(r, g, b, a);
}

function drawGlow(cx, cy, rx, ry, r1, g1, b1, a1, r2, g2, b2, a2) {
  var rect = $.NSMakeRect(cx - rx, cy - ry, rx * 2, ry * 2);
  var oval = $.NSBezierPath.bezierPathWithOvalInRect(rect);
  var grad = $.NSGradient.alloc.initWithColors($([
    rgba(r1, g1, b1, a1),
    rgba(r2, g2, b2, a2),
    rgba(r2, g2, b2, 0.0)
  ]));
  grad.drawInBezierPathRelativeCenterPosition(oval, $.NSMakePoint(0, 0));
}

function run(argv) {
  var outDir = (argv && argv.length > 0) ? argv[0] : "./lightleak";
  var scale = (argv && argv.length > 1) ? parseFloat(argv[1]) : 1.0;
  var W = 1280, H = 720;
  var pw = Math.round(W * scale), ph = Math.round(H * scale);
  var nFrames = 24;

  var fm = $.NSFileManager.defaultManager;
  fm.createDirectoryAtPathWithIntermediateDirectoriesAttributesError($(outDir), true, $(), null);

  for (var i = 0; i < nFrames; i++) {
    var u = i / (nFrames - 1); // 0.0 .. 1.0
    var intensity = Math.pow(Math.sin(Math.PI * u), 1.45);

    var rep = $.NSBitmapImageRep.alloc.initWithBitmapDataPlanesPixelsWidePixelsHighBitsPerSampleSamplesPerPixelHasAlphaIsPlanarColorSpaceNameBytesPerRowBitsPerPixel(
      $(), pw, ph, 8, 4, true, false, $.NSCalibratedRGBColorSpace, 0, 0
    );
    var ctx = $.NSGraphicsContext.graphicsContextWithBitmapImageRep(rep);
    $.NSGraphicsContext.saveGraphicsState;
    $.NSGraphicsContext.setCurrentContext(ctx);
    ctx.setShouldAntialias(true);

    // Pure black background required for additive/screen film burn
    rgba(0, 0, 0, 1.0).setFill;
    $.NSRectFill($.NSMakeRect(0, 0, pw, ph));

    var xf = $.NSAffineTransform.transform;
    xf.scaleBy(scale);
    xf.concat;

    if (intensity > 0.005) {
      // Sweeping warm amber-gold primary film burn (right -> left across cut)
      var cx1 = W * (1.08 - 0.96 * u);
      var cy1 = H * (0.46 + 0.16 * Math.sin(Math.PI * u));
      drawGlow(
        cx1, cy1, 560, 480,
        1.00, 0.72, 0.28, 0.86 * intensity,
        0.96, 0.44, 0.14, 0.42 * intensity
      );

      // Soft peach-crimson vintage emulsion edge flare
      var cx2 = W * (0.18 + 0.78 * u);
      var cy2 = H * (0.64 - 0.26 * u);
      drawGlow(
        cx2, cy2, 460, 420,
        0.98, 0.42, 0.20, 0.56 * intensity,
        0.88, 0.24, 0.12, 0.24 * intensity
      );

      // Luminous champagne-white core bloom near peak frame
      var peakBloom = Math.pow(Math.sin(Math.PI * u), 3.0);
      if (peakBloom > 0.01) {
        drawGlow(
          W * (0.66 - 0.30 * u), H * 0.50, 380, 360,
          1.00, 0.95, 0.78, 0.72 * peakBloom,
          1.00, 0.80, 0.42, 0.30 * peakBloom
        );
      }
    }

    $.NSGraphicsContext.restoreGraphicsState;
    var pad = (i < 10 ? "0" : "") + i;
    var fn = outDir + "/ll_" + pad + ".png";
    var data = rep.representationUsingTypeProperties($.NSBitmapImageFileTypePNG, $({}));
    data.writeToFileAtomically($(fn), true);
  }

  console.log("Rendered " + nFrames + " golden light-leak frames (" + pw + "x" + ph + ") into " + outDir);
}
