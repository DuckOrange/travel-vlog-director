// =============================================================================
// Universal 4K Single-Photo Cinema Cover Generator (macOS JXA / AppKit)
// 16:9 Full Frame + Centered 4:3 Safe Zone (Bilibili / YouTube / Xiaohongshu)
// =============================================================================
// Design Standard:
//   - Canvas: 3840x2160 (1280x720 design space x 3.0 CTM scale)
//   - Pure SINGLE untouched 4K photograph (no cluttered Polaroid collages!)
//   - Centered 4:3 recommended cover safe zone:
//       720p design space: x = 160..1120 (width = 960)
//       4K pixel space:    x = 480..3360 (width = 2880)
//   - Keep BOTH typography AND the hero landmark/subject inside x = 160..1120!
//
// Usage:
//   1. Pre-crop, straighten, and grade base 4K photo with FFmpeg (remove sun
//      glare and place hero subject cleanly opposite text inside x=480..3360):
//        ffmpeg -y -i raw_photo.jpg \
//          -vf "scale=3840:2160:force_original_aspect_ratio=increase,crop=3840:2160,eq=contrast=1.06:saturation=1.12" \
//          -q:v 2 base_4k.jpg
//   2. Copy this template to scratch/<ep>/make_covers_4k.js, edit CONFIG, run:
//        osascript -l JavaScript scratch/<ep>/make_covers_4k.js
//   3. MANDATORY Centered 4:3 Safe-Zone QC (inspect visually before exporting!):
//        ffmpeg -y -i cover_4k.jpg \
//          -vf "drawbox=x=480:y=0:w=2880:h=2160:color=cyan@0.9:t=12,scale=1280:720" \
//          -q:v 2 cover_qc_4x3.jpg
// =============================================================================

ObjC.import("AppKit");
ObjC.import("CoreGraphics");
ObjC.import("Foundation");

var W = 1280, H = 720, S = 3.0;
var W4 = 3840, H4 = 2160;

// ---- Helpers ----------------------------------------------------------------
function fontOr(name, size) {
  var f = $.NSFont.fontWithNameSize(name, size);
  if (!f || f.isNil()) f = $.NSFont.systemFontOfSizeWeight(size, 0.25);
  return f;
}
function makeShadow(blur, dy, alpha) {
  var sh = $.NSShadow.alloc.init;
  sh.setShadowBlurRadius(blur);
  sh.setShadowOffset($.NSMakeSize(0, dy));
  sh.setShadowColor($.NSColor.colorWithCalibratedRedGreenBlueAlpha(0, 0, 0, alpha));
  return sh;
}
function makeAttrs(fontName, size, r, g, b, a, kern, sh) {
  var d = $.NSMutableDictionary.dictionary;
  d.setObjectForKey(fontOr(fontName, size), $.NSFontAttributeName);
  d.setObjectForKey($.NSColor.colorWithCalibratedRedGreenBlueAlpha(r, g, b, a), $.NSForegroundColorAttributeName);
  if (kern !== null && kern !== undefined) d.setObjectForKey($(kern), $.NSKernAttributeName);
  if (sh) d.setObjectForKey(sh, $.NSShadowAttributeName);
  return d;
}
function drawGoldPill(x, y, text, fontName, fontSize, r, g, b, kern, padX, boxH, bgAlpha) {
  var attrs = makeAttrs(fontName, fontSize, r, g, b, 0.98, kern, null);
  var ns = $(text);
  var sz = ns.sizeWithAttributes(attrs);
  $.NSColor.colorWithCalibratedRedGreenBlueAlpha(0.03, 0.04, 0.08, bgAlpha).setFill;
  $.NSBezierPath.bezierPathWithRoundedRectXRadiusYRadius(
    $.NSMakeRect(x, y, sz.width + padX * 2, boxH), 5, 5
  ).fill;
  // Signature 4.5px vertical warm-gold accent bar
  $.NSColor.colorWithCalibratedRedGreenBlueAlpha(0.98, 0.84, 0.48, 0.96).setFill;
  $.NSRectFill($.NSMakeRect(x, y + 6, 4.5, boxH - 12));
  ns.drawAtPointWithAttributes($.NSMakePoint(x + padX, y + (boxH - sz.height) / 2.0), attrs);
  return sz.width + padX * 2;
}
function drawGoldRoute(lx0, lx1, ay, stops, fontName, fontSize, shMed) {
  $.NSColor.colorWithCalibratedRedGreenBlueAlpha(0.99, 0.85, 0.48, 0.96).setFill;
  $.NSRectFill($.NSMakeRect(lx0, ay - 1.5, lx1 - lx0, 3.2));
  var aStop = makeAttrs(fontName, fontSize, 0.99, 0.98, 0.95, 0.98, 1.1, shMed);
  for (var i = 0; i < stops.length; i++) {
    var u = stops.length === 1 ? 0.5 : i / (stops.length - 1);
    var dx = lx0 + u * (lx1 - lx0);
    var r = (i === 0 || i === stops.length - 1) ? 6.0 : 4.6;
    $.NSColor.colorWithCalibratedRedGreenBlueAlpha(1.0, 0.90, 0.56, 0.36).setFill;
    $.NSBezierPath.bezierPathWithOvalInRect($.NSMakeRect(dx - 11, ay - 11, 22, 22)).fill;
    $.NSColor.colorWithCalibratedRedGreenBlueAlpha(0.99, 0.86, 0.50, 0.99).setFill;
    $.NSBezierPath.bezierPathWithOvalInRect($.NSMakeRect(dx - r, ay - r, r * 2, r * 2)).fill;
    var ns = $(stops[i]), nw = ns.sizeWithAttributes(aStop).width;
    var tx = (i === 0) ? dx - 2 : (i === stops.length - 1 ? dx - nw + 2 : dx - nw / 2.0);
    ns.drawAtPointWithAttributes($.NSMakePoint(tx, ay - 38), aStop);
  }
}

function renderCover(baseImgPath, outJpgPath, drawOverlayFn) {
  var img = $.NSImage.alloc.initWithContentsOfFile(baseImgPath);
  if (!img || img.isNil()) throw new Error("Failed to load image: " + baseImgPath);
  var rep = $.NSBitmapImageRep.alloc.initWithBitmapDataPlanesPixelsWidePixelsHighBitsPerSampleSamplesPerPixelHasAlphaIsPlanarColorSpaceNameBytesPerRowBitsPerPixel(
    $(), W4, H4, 8, 4, true, false, $.NSCalibratedRGBColorSpace, 0, 0
  );
  var ctx = $.NSGraphicsContext.graphicsContextWithBitmapImageRep(rep);
  $.NSGraphicsContext.saveGraphicsState;
  $.NSGraphicsContext.setCurrentContext(ctx);
  ctx.setShouldAntialias(true);
  ctx.setImageInterpolation($.NSImageInterpolationHigh);

  img.drawInRectFromRectOperationFraction(
    $.NSMakeRect(0, 0, W4, H4), $.NSZeroRect, $.NSCompositingOperationSourceOver, 1.0
  );

  var xf = $.NSAffineTransform.transform;
  xf.scaleBy(S);
  xf.concat;
  drawOverlayFn();

  $.NSGraphicsContext.restoreGraphicsState;
  var props = $.NSMutableDictionary.dictionary;
  props.setObjectForKey($(0.93), $.NSImageCompressionFactor);
  var jpg = rep.representationUsingTypeProperties($.NSBitmapImageFileTypeJPEG, props);
  jpg.writeToFileAtomically(outJpgPath, true);
  console.log("Wrote 4:3-safe 4K cover:", outJpgPath);
}

// =============================================================================
// LAYOUT 1: "bottom-scrim" — Full-Frame Hero Subject in Upper 70%
// Best when hero subject is centered (portraits, parades, streets, wide vistas)
// All text sits cleanly inside x = 184..1040 (well inside 4:3 box x = 160..1120)
// =============================================================================
function renderBottomScrimCover(cfg) {
  var titleFont = cfg.titleFont || "PingFangSC-Semibold";
  var medFont   = cfg.medFont   || "PingFangSC-Medium";
  var regFont   = cfg.regFont   || "PingFangSC-Regular";
  var titleSize = cfg.titleSize || 82;

  renderCover(cfg.baseImg, cfg.outJpg, function() {
    var gBot = $.NSGradient.alloc.initWithColors($([
      $.NSColor.colorWithCalibratedRedGreenBlueAlpha(0.03, 0.03, 0.07, 0.90),
      $.NSColor.colorWithCalibratedRedGreenBlueAlpha(0.03, 0.03, 0.07, 0.55),
      $.NSColor.colorWithCalibratedRedGreenBlueAlpha(0.03, 0.03, 0.07, 0.0)
    ]));
    gBot.drawInRectAngle($.NSMakeRect(0, 0, W, 310), 90);

    var x0 = 184; // Safe left margin inside centered 4:3 box (x = 160..1120)
    var shBig = makeShadow(18, -3, 0.78);
    var shMed = makeShadow(10, -2, 0.65);

    drawGoldPill(x0, H - 84, cfg.topTag, "AvenirNext-DemiBold", 19, 0.99, 0.87, 0.54, 2.4, 17, 40, 0.66);
    drawGoldPill(x0, 224, cfg.kicker, regFont, 23, 0.98, 0.97, 0.94, 1.6, 19, 44, 0.72);

    var aW = makeAttrs(titleFont, titleSize, 0.99, 0.99, 0.99, 0.99, 3.0, shBig);
    var aG = makeAttrs(titleFont, titleSize + 2, 0.99, 0.85, 0.46, 0.99, 3.0, shBig);
    var p1 = $(cfg.titleWhite), p2 = $(cfg.titleGold);
    var w1 = p1.sizeWithAttributes(aW).width;
    p1.drawAtPointWithAttributes($.NSMakePoint(x0 - 2, 118), aW);
    p2.drawAtPointWithAttributes($.NSMakePoint(x0 + w1 + 2, 116), aG);

    drawGoldRoute(x0 + 4, 1040, 80, cfg.stops, medFont, 22, shMed);
  });
}

// =============================================================================
// LAYOUT 2: "left-sky" — Architecture / Landmark Cleanly on Right Half
// Best when clean sky/water sits at x = 160..560 and hero sits at x = 570..1115
// ZERO text overlaps the landmark; BOTH fit inside centered 4:3 (x = 160..1120)
// =============================================================================
function renderLeftSkyCover(cfg) {
  var titleFont = cfg.titleFont || "PingFangSC-Semibold";
  var medFont   = cfg.medFont   || "PingFangSC-Medium";
  var regFont   = cfg.regFont   || "PingFangSC-Regular";
  var titleSize = cfg.titleSize || 84;

  renderCover(cfg.baseImg, cfg.outJpg, function() {
    var gLeft = $.NSGradient.alloc.initWithColors($([
      $.NSColor.colorWithCalibratedRedGreenBlueAlpha(0.02, 0.03, 0.06, 0.70),
      $.NSColor.colorWithCalibratedRedGreenBlueAlpha(0.02, 0.03, 0.06, 0.34),
      $.NSColor.colorWithCalibratedRedGreenBlueAlpha(0.02, 0.03, 0.06, 0.0)
    ]));
    gLeft.drawInRectAngle($.NSMakeRect(0, 0, 620, H), 0);

    var gBot = $.NSGradient.alloc.initWithColors($([
      $.NSColor.colorWithCalibratedRedGreenBlueAlpha(0.02, 0.03, 0.06, 0.46),
      $.NSColor.colorWithCalibratedRedGreenBlueAlpha(0.02, 0.03, 0.06, 0.0)
    ]));
    gBot.drawInRectAngle($.NSMakeRect(0, 0, W, 180), 90);

    var x0 = 182; // Safe left margin inside centered 4:3 box (x = 160..1120)
    var shBig = makeShadow(18, -3, 0.76);
    var shMed = makeShadow(10, -2, 0.62);

    drawGoldPill(x0, H - 92, cfg.topTag, "AvenirNext-DemiBold", 19, 0.99, 0.87, 0.54, 2.4, 17, 40, 0.68);

    var aSmallH = makeAttrs(medFont, 32, 0.96, 0.97, 0.99, 0.97, 2.6, shMed);
    $(cfg.kicker).drawAtPointWithAttributes($.NSMakePoint(x0, 504), aSmallH);

    var aW = makeAttrs(titleFont, titleSize, 0.99, 0.99, 0.99, 0.99, 4.0, shBig);
    var aG = makeAttrs(titleFont, titleSize + 2, 0.99, 0.85, 0.46, 0.99, 4.0, shBig);
    $(cfg.titleLine1White).drawAtPointWithAttributes($.NSMakePoint(x0 - 3, 398), aW);
    $(cfg.titleLine2Gold).drawAtPointWithAttributes($.NSMakePoint(x0 - 3, 294), aG);

    drawGoldRoute(x0 + 4, 548, 232, cfg.stops, medFont, 21, shMed);
    drawGoldPill(x0, 96, cfg.subTag, regFont, 22, 0.98, 0.97, 0.94, 1.2, 18, 50, 0.76);
  });
}

// ---- Example Invocations (edit when copying into scratch/) ------------------
/*
// Chinese / Bilingual example:
renderBottomScrimCover({
  baseImg: "/path/to/base_4k_a.jpg",
  outJpg:  "/path/to/CoverA_4K.jpg",
  topTag:  "KYOTO  ·  AUTUMN  ·  4K",
  kicker:  "清晨六点的京都古巷  ·  纯享现场钟声原声",
  titleWhite: "闯入京都的",
  titleGold:  "红叶晨光",
  stops: ["清水寺晨光", "二年坂石阶", "鸭川日落"]
});

// English example (use AvenirNext-DemiBold / AvenirNext-Medium / AvenirNext-Regular):
renderLeftSkyCover({
  baseImg: "/path/to/base_4k_b.jpg",
  outJpg:  "/path/to/CoverB_4K.jpg",
  titleFont: "AvenirNext-DemiBold",
  medFont:   "AvenirNext-Medium",
  regFont:   "AvenirNext-Regular",
  titleSize: 66,
  topTag:  "PARIS  ·  4K UHD",
  kicker:  "GOLDEN HOUR WALK",
  titleLine1White: "LIGHT OVER",
  titleLine2Gold:  "THE SEINE",
  stops: ["Ile de la Cite", "Notre-Dame", "Left Bank"],
  subTag: "Candid Audio · Gothic Rose Window · 4K"
});
*/
