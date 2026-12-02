const express = require("express");
const cors = require("cors");
const path = require("path");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const rateLimit = require("express-rate-limit");

require("dotenv").config({ path: path.join(__dirname, ".env") });

const {
  ADMIN_PASSWORD,
  JWT_SECRET,
  CLIENT_URL,
  PORT = 5000,
  NODE_ENV,
} = process.env;
const MONGO_URI = process.env.MONGO_URI || process.env.MONGODB_URI;
if (!MONGO_URI || !ADMIN_PASSWORD || !JWT_SECRET || !CLIENT_URL) {
  console.error(
    "Missing MONGO_URI, ADMIN_PASSWORD, JWT_SECRET or CLIENT_URL in server/.env",
  );
  process.exit(1);
}

const app = express();
app.set("trust proxy", 1);
app.use(
  cors({
    origin: CLIENT_URL,
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);
app.use(express.json({ limit: "100kb" }));

/* ---------- Constants ---------- */
const KINDS = ["video", "call", "meet", "merch"];
const STATUSES = ["pending", "approved", "delivered", "rejected"];
const SERVICES = ["", "venmo", "cashapp", "zelle", "paypal", "chime"];
const normalizeService = (v) => {
  const s = String(v || "")
    .trim()
    .toLowerCase();
  return s === "cash app" ? "cashapp" : s;
};

/* ---------- Models ---------- */
const Offering = mongoose.model(
  "Offering",
  new mongoose.Schema(
    {
      title: { type: String, required: true, trim: true },
      kind: { type: String, enum: KINDS, default: "video" },
      description: { type: String, default: "" },
      priceUsd: { type: Number, required: true, min: 0 },
      active: { type: Boolean, default: true },
      sortOrder: { type: Number, default: 0 },
      slotsTotal: { type: Number, default: 0, min: 0 }, // 0 = unlimited
      slotsTaken: { type: Number, default: 0, min: 0 },
      includesText: { type: String, default: "" }, // e.g. "Includes a signed photo"
      collectShipping: { type: Boolean, default: false }, // ask for a shipping address
      shippingFeeUsd: { type: Number, default: 0, min: 0 },
      sizes: { type: [String], default: [] }, // e.g. T-shirt sizes
      isCustom: { type: Boolean, default: false }, // free-form "custom" video
    },
    { timestamps: true },
  ),
);

const paymentMethodSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    service: {
      type: String,
      enum: SERVICES,
      default: "",
      set: normalizeService,
    },
    name: { type: String, default: "" },
    paymentInfo: { type: String, default: "" },
    imageUrl: { type: String, default: "" },
  },
  { _id: false },
);

const Settings = mongoose.model(
  "Settings",
  new mongoose.Schema({
    key: { type: String, default: "main", unique: true },
    xmrAddress: { type: String, default: "" },
    xmrNote: { type: String, default: "" },
    giftCardTypes: {
      type: [String],
      default: ["Amazon", "Steam", "Google Play", "Apple / iTunes"],
    },
    giftCardMaxUsd: { type: Number, default: 300, min: 0 }, // gift cards hidden above this total (0 = no limit)
    weeklyLimits: {
      // orders per week by type (0 = no limit)
      video: { type: Number, default: 0, min: 0 },
      call: { type: Number, default: 0, min: 0 },
      meet: { type: Number, default: 0, min: 0 },
      merch: { type: Number, default: 0, min: 0 },
    },
    paymentMethods: { type: [paymentMethodSchema], default: [] },
  }),
);

const Order = mongoose.model(
  "Order",
  new mongoose.Schema(
    {
      ref: { type: String, unique: true },
      checkoutId: { type: mongoose.Schema.Types.ObjectId, ref: "Checkout" },
      fullName: String,
      email: String,
      phone: { type: String, default: "" },
      offering: { type: mongoose.Schema.Types.ObjectId, ref: "Offering" },
      title: String,
      kind: { type: String, enum: KINDS },
      priceUsd: Number,
      shippingFeeUsd: { type: Number, default: 0 },
      amountUsd: Number,
      details: {
        forName: String,
        occasion: String,
        instructions: String,
        pronunciation: String,
        preferredTimes: String,
        timeZone: String,
        notes: String,
        size: String,
        shipping: {
          line1: String,
          line2: String,
          city: String,
          state: String,
          zip: String,
          country: String,
        },
      },
      method: { type: String, enum: ["xmr", "giftcard", "custom"] },
      xmrAddress: String,
      xmrAmount: Number,
      giftCardType: String,
      giftCardValueUsd: Number,
      giftCardNote: String,
      customPaymentId: String,
      customPaymentService: String,
      customPaymentName: String,
      customPaymentInfo: String,
      proofUrls: [String],
      status: { type: String, enum: STATUSES, default: "pending" },
    },
    { timestamps: true },
  ),
);

const Checkout = mongoose.model(
  "Checkout",
  new mongoose.Schema(
    {
      fullName: String,
      email: String,
      phone: { type: String, default: "" },
      offering: { type: mongoose.Schema.Types.ObjectId, ref: "Offering" },
      title: String,
      kind: { type: String, enum: KINDS },
      priceUsd: Number,
      shippingFeeUsd: { type: Number, default: 0 },
      amountUsd: Number,
      details: {
        forName: String,
        occasion: String,
        instructions: String,
        pronunciation: String,
        preferredTimes: String,
        timeZone: String,
        notes: String,
        size: String,
        shipping: {
          line1: String,
          line2: String,
          city: String,
          state: String,
          zip: String,
          country: String,
        },
      },
    },
    { timestamps: true },
  ),
);

const getSettings = () =>
  Settings.findOneAndUpdate(
    { key: "main" },
    {},
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );

/* ---------- Helpers ---------- */
const h = (fn) => (req, res) =>
  fn(req, res).catch((e) => {
    console.error(e);
    res.status(500).json({ error: "Server error. Please try again." });
  });
const sha = (s) => crypto.createHash("sha256").update(String(s)).digest();
const s = (v, max) =>
  String(v ?? "")
    .trim()
    .slice(0, max);
const num = (v, d) =>
  Number.isFinite(Number(v)) && v !== "" && v !== null ? Number(v) : d;
const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phoneRe = /^\+\d{1,4} \d{4,14}$/;
const xmrRe = /^[48][1-9A-HJ-NP-Za-km-z]{94}$|^4[1-9A-HJ-NP-Za-km-z]{105}$/;
const isCloudinary = (u) =>
  typeof u === "string" && u.startsWith("https://res.cloudinary.com/");
const paymentMethodReady = (m) =>
  Boolean(m.service && m.name?.trim() && (m.paymentInfo?.trim() || m.imageUrl));

// Monday 00:00 UTC of the current week
const weekStart = () => {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d;
};
const weeklyUsed = (kind) =>
  Order.countDocuments({
    kind,
    status: { $ne: "rejected" },
    createdAt: { $gte: weekStart() },
  });

let rateCache = { usd: null, at: 0 };
async function xmrUsd() {
  if (rateCache.usd && Date.now() - rateCache.at < 60000) return rateCache.usd;
  try {
    const r = await fetch(
      "https://api.coingecko.com/api/v3/simple/price?ids=monero&vs_currencies=usd",
    );
    const j = await r.json();
    rateCache = { usd: j.monero.usd, at: Date.now() };
  } catch {
    console.warn("XMR rate fetch failed");
  }
  return rateCache.usd;
}

const orderLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
});
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
});

const auth = (req, res, next) => {
  try {
    jwt.verify(
      (req.headers.authorization || "").replace("Bearer ", ""),
      JWT_SECRET,
    );
    next();
  } catch {
    res.status(401).json({ error: "Please log in again." });
  }
};

/* ---------- Order validation ---------- */
async function orderInput(b) {
  const fullName = s(b.fullName, 100);
  const email = s(b.email, 254).toLowerCase();
  const phone = s(b.phone, 30);
  if (fullName.length < 2) return { error: "Enter your full name." };
  if (!emailRe.test(email)) return { error: "Enter a valid email address." };
  if (phone && !phoneRe.test(phone))
    return { error: "Enter a valid phone number or leave it empty." };
  if (!mongoose.isValidObjectId(b.offeringId))
    return { error: "Pick what you want to order." };

  const offering = await Offering.findOne({ _id: b.offeringId, active: true });
  if (!offering) return { error: "This option is not available." };
  if (offering.slotsTotal > 0 && offering.slotsTaken >= offering.slotsTotal)
    return { error: "This option is sold out." };

  const d = b.details || {};
  const details = {};
  if (offering.kind === "video") {
    details.forName = s(d.forName, 80);
    details.occasion = s(d.occasion, 80);
    details.instructions = s(d.instructions, 1000);
    details.pronunciation = s(d.pronunciation, 100);
    if (details.forName.length < 2)
      return { error: "Tell us who the video is for." };
    if (details.instructions.length < 5)
      return { error: "Tell us what Cornell should say in the video." };
  } else if (offering.kind === "call" || offering.kind === "meet") {
    details.preferredTimes = s(d.preferredTimes, 500);
    details.timeZone = s(d.timeZone, 60);
    details.notes = s(d.notes, 500);
    if (details.preferredTimes.length < 3)
      return { error: "Tell us which days and times suit you." };
  }
  if (offering.collectShipping) {
    const sh = d.shipping || {};
    details.shipping = {
      line1: s(sh.line1, 120),
      line2: s(sh.line2, 120),
      city: s(sh.city, 80),
      state: s(sh.state, 60),
      zip: s(sh.zip, 20),
      country: s(sh.country, 60),
    };
    if (
      !details.shipping.line1 ||
      !details.shipping.city ||
      !details.shipping.zip ||
      !details.shipping.country
    ) {
      return { error: "Enter the full shipping address." };
    }
  }
  if (offering.sizes.length) {
    details.size = s(d.size, 20);
    if (!offering.sizes.includes(details.size))
      return { error: "Pick a size." };
  }

  const shippingFeeUsd = offering.collectShipping ? offering.shippingFeeUsd : 0;
  return {
    offering,
    data: {
      fullName,
      email,
      phone,
      offering: offering._id,
      title: offering.title,
      kind: offering.kind,
      priceUsd: offering.priceUsd,
      shippingFeeUsd,
      amountUsd: +(offering.priceUsd + shippingFeeUsd).toFixed(2),
      details,
    },
  };
}

/* ---------- Public routes ---------- */
app.get("/api/health", (req, res) => res.json({ ok: true }));

app.post(
  "/api/checkouts",
  orderLimiter,
  h(async (req, res) => {
    const input = await orderInput(req.body || {});
    if (input.error) return res.status(400).json({ error: input.error });
    const checkout = await Checkout.create(input.data);
    res.status(201).json({ checkoutId: checkout._id });
  }),
);

app.patch(
  "/api/checkouts/:id",
  orderLimiter,
  h(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id))
      return res.status(404).json({ error: "Checkout not found." });
    const input = await orderInput(req.body || {});
    if (input.error) return res.status(400).json({ error: input.error });
    const checkout = await Checkout.findByIdAndUpdate(
      req.params.id,
      input.data,
      { new: true, runValidators: true },
    );
    if (!checkout)
      return res.status(404).json({ error: "Checkout not found." });
    res.json({ checkoutId: checkout._id });
  }),
);

app.get(
  "/api/offerings",
  h(async (req, res) => {
    const [list, settings] = await Promise.all([
      Offering.find({ active: true }).sort({ sortOrder: 1, createdAt: 1 }),
      getSettings(),
    ]);
    const limits = settings.weeklyLimits?.toObject
      ? settings.weeklyLimits.toObject()
      : settings.weeklyLimits || {};
    const weekly = {};
    for (const k of KINDS) {
      const limit = limits[k] || 0;
      weekly[k] =
        limit > 0
          ? { limit, left: Math.max(0, limit - (await weeklyUsed(k))) }
          : null;
    }
    res.json({
      weekly,
      offerings: list.map((o) => ({
        id: o._id,
        title: o.title,
        kind: o.kind,
        description: o.description,
        priceUsd: o.priceUsd,
        includesText: o.includesText,
        collectShipping: o.collectShipping,
        shippingFeeUsd: o.shippingFeeUsd,
        sizes: o.sizes,
        isCustom: o.isCustom,
        slotsLeft:
          o.slotsTotal > 0 ? Math.max(0, o.slotsTotal - o.slotsTaken) : null,
      })),
    });
  }),
);

app.get(
  "/api/settings",
  h(async (req, res) => {
    const st = await getSettings();
    res.json({
      xmrAddress: st.xmrAddress,
      xmrNote: st.xmrNote,
      giftCardTypes: st.giftCardTypes,
      giftCardMaxUsd: st.giftCardMaxUsd,
      paymentMethods: st.paymentMethods
        .filter(paymentMethodReady)
        .map(({ id, service, name, paymentInfo, imageUrl }) => ({
          id,
          service,
          name,
          paymentInfo,
          imageUrl,
        })),
    });
  }),
);

app.get(
  "/api/xmr-rate",
  h(async (req, res) => {
    const usd = await xmrUsd();
    if (!usd) return res.status(503).json({ error: "Rate unavailable." });
    res.json({ usd });
  }),
);

app.post(
  "/api/orders",
  orderLimiter,
  h(async (req, res) => {
    const b = req.body || {};
    const bad = (msg) => res.status(400).json({ error: msg });
    const input = await orderInput(b);
    if (input.error) return bad(input.error);
    const { offering, data } = input;

    if (!["xmr", "giftcard", "custom"].includes(b.method))
      return bad("Pick a payment method.");
    const proofUrls = Array.isArray(b.proofUrls)
      ? b.proofUrls.filter(isCloudinary).slice(0, 6)
      : [];
    if (!proofUrls.length)
      return bad("Upload your receipt or gift card photos.");

    let checkoutId;
    if (b.checkoutId) {
      if (!mongoose.isValidObjectId(b.checkoutId))
        return bad("This checkout could not be verified. Please try again.");
      const checkout = await Checkout.findOne({
        _id: b.checkoutId,
        email: data.email,
        offering: offering._id,
      });
      if (!checkout)
        return bad("This checkout could not be verified. Please try again.");
      checkoutId = checkout._id;
    }

    const settings = await getSettings();
    const doc = { ...data, method: b.method, proofUrls };
    if (checkoutId) doc.checkoutId = checkoutId;

    if (b.method === "xmr") {
      if (!settings.xmrAddress)
        return bad("Monero payments are not available right now.");
      const rate = await xmrUsd();
      doc.xmrAddress = settings.xmrAddress;
      doc.xmrAmount = rate ? +(data.amountUsd / rate).toFixed(6) : null;
    } else if (b.method === "giftcard") {
      if (
        settings.giftCardMaxUsd > 0 &&
        data.amountUsd > settings.giftCardMaxUsd
      )
        return bad(
          "Gift cards are not accepted for orders this large. Choose another method.",
        );
      if (!settings.giftCardTypes.includes(b.giftCardType))
        return bad("Pick a gift card type.");
      const value = Number(b.giftCardValueUsd);
      if (!(value >= data.amountUsd))
        return bad(`Gift card value must be at least $${data.amountUsd}.`);
      doc.giftCardType = b.giftCardType;
      doc.giftCardValueUsd = value;
      doc.giftCardNote = s(b.giftCardNote, 300);
    } else {
      const pm = settings.paymentMethods.find(
        (m) => m.id === b.paymentMethodId && paymentMethodReady(m),
      );
      if (!pm)
        return bad(
          "That payment method is no longer available. Choose another method.",
        );
      Object.assign(doc, {
        customPaymentId: pm.id,
        customPaymentService: pm.service,
        customPaymentName: pm.name,
        customPaymentInfo: pm.paymentInfo,
      });
    }

    // Hold a slot atomically when this option has limited slots
    const limited = offering.slotsTotal > 0;
    if (limited) {
      const held = await Offering.findOneAndUpdate(
        { _id: offering._id, $expr: { $lt: ["$slotsTaken", "$slotsTotal"] } },
        { $inc: { slotsTaken: 1 } },
      );
      if (!held)
        return res.status(409).json({ error: "This option just sold out." });
    }
    const release = () =>
      limited
        ? Offering.updateOne(
            { _id: offering._id },
            { $inc: { slotsTaken: -1 } },
          )
        : null;

    let order;
    try {
      order = await Order.create({
        ...doc,
        ref: "CY-" + crypto.randomBytes(3).toString("hex").toUpperCase(),
      });
    } catch (e) {
      await release();
      throw e;
    }

    // Weekly cap by type (checked after saving so two people cannot both take the last spot)
    const cap = settings.weeklyLimits?.[offering.kind] || 0;
    if (cap > 0 && (await weeklyUsed(offering.kind)) > cap) {
      await Order.deleteOne({ _id: order._id });
      await release();
      return res
        .status(409)
        .json({
          error: "This week’s spots are taken. Please try again next week.",
        });
    }
    res.status(201).json({ ref: order.ref });
  }),
);

app.post(
  "/api/orders/status",
  orderLimiter,
  h(async (req, res) => {
    const ref = s(req.body?.ref, 20).toUpperCase();
    const email = s(req.body?.email, 254).toLowerCase();
    const o = await Order.findOne({ ref, email });
    if (!o)
      return res
        .status(404)
        .json({
          error: "No order found. Check your reference code and email.",
        });
    res.json({ status: o.status, ref: o.ref, title: o.title, kind: o.kind });
  }),
);

/* ---------- Admin routes ---------- */
app.post("/api/admin/login", loginLimiter, (req, res) => {
  const ok = crypto.timingSafeEqual(
    sha(req.body?.password ?? ""),
    sha(ADMIN_PASSWORD),
  );
  if (!ok) return res.status(401).json({ error: "Wrong password." });
  res.json({
    token: jwt.sign({ role: "admin" }, JWT_SECRET, { expiresIn: "12h" }),
  });
});

app.get(
  "/api/admin/orders",
  auth,
  h(async (req, res) => {
    res.json(await Order.find().sort({ createdAt: -1 }).limit(500));
  }),
);

app.get(
  "/api/admin/checkouts",
  auth,
  h(async (req, res) => {
    const completedCheckoutIds = await Order.distinct("checkoutId", {
      checkoutId: { $type: "objectId" },
    });
    res.json(
      await Checkout.find({ _id: { $nin: completedCheckoutIds } })
        .sort({ createdAt: -1 })
        .limit(500),
    );
  }),
);

app.patch(
  "/api/admin/orders/:id",
  auth,
  h(async (req, res) => {
    const { status } = req.body || {};
    if (!STATUSES.includes(status))
      return res.status(400).json({ error: "Invalid status." });
    if (!mongoose.isValidObjectId(req.params.id))
      return res.status(404).json({ error: "Order not found." });
    const o = await Order.findById(req.params.id);
    if (!o) return res.status(404).json({ error: "Order not found." });
    const wasHeld = o.status !== "rejected";
    const willHold = status !== "rejected";
    const off = o.offering ? await Offering.findById(o.offering) : null;
    if (off && off.slotsTotal > 0) {
      if (wasHeld && !willHold) {
        await Offering.updateOne(
          { _id: off._id },
          { $inc: { slotsTaken: -1 } },
        );
      } else if (!wasHeld && willHold) {
        const held = await Offering.findOneAndUpdate(
          { _id: off._id, $expr: { $lt: ["$slotsTaken", "$slotsTotal"] } },
          { $inc: { slotsTaken: 1 } },
        );
        if (!held)
          return res
            .status(409)
            .json({
              error: "Those slots were taken. Cannot restore this order.",
            });
      }
    }
    o.status = status;
    await o.save();
    res.json(o);
  }),
);

app.get(
  "/api/admin/settings",
  auth,
  h(async (req, res) => res.json(await getSettings())),
);

app.put(
  "/api/admin/settings",
  auth,
  h(async (req, res) => {
    const {
      xmrAddress = "",
      xmrNote = "",
      giftCardTypes = [],
      giftCardMaxUsd = 0,
      weeklyLimits = {},
    } = req.body || {};
    const addr = String(xmrAddress).replace(/\s+/g, "");
    if (addr && !xmrRe.test(addr))
      return res
        .status(400)
        .json({
          error:
            "That does not look like a valid Monero address. Copy it again from your wallet.",
        });
    const update = {
      xmrAddress: addr,
      xmrNote: s(xmrNote, 300),
      giftCardTypes: [
        ...new Set(giftCardTypes.map((t) => String(t).trim()).filter(Boolean)),
      ],
      giftCardMaxUsd: Math.max(0, num(giftCardMaxUsd, 0)),
      weeklyLimits: Object.fromEntries(
        KINDS.map((k) => [k, Math.max(0, Math.floor(num(weeklyLimits[k], 0)))]),
      ),
    };
    if (
      Object.prototype.hasOwnProperty.call(req.body || {}, "paymentMethods")
    ) {
      if (!Array.isArray(req.body.paymentMethods))
        return res
          .status(400)
          .json({ error: "Payment methods must be a list." });
      const ids = new Set();
      const paymentMethods = [];
      for (const m of req.body.paymentMethods) {
        if (!m || typeof m !== "object" || Array.isArray(m))
          return res
            .status(400)
            .json({ error: "Payment method details are invalid." });
        const id = String(m.id || crypto.randomUUID());
        const service = normalizeService(m.service);
        const name = s(m.name, 100);
        const paymentInfo = s(m.paymentInfo, 500);
        const imageUrl = s(m.imageUrl, 500);
        if (!/^[\w-]{1,80}$/.test(id) || ids.has(id))
          return res
            .status(400)
            .json({ error: "Each payment method needs a unique ID." });
        if (!SERVICES.includes(service))
          return res
            .status(400)
            .json({ error: "Choose a supported payment service." });
        if (imageUrl && !isCloudinary(imageUrl))
          return res
            .status(400)
            .json({
              error:
                "Payment images must be uploaded through the image uploader.",
            });
        ids.add(id);
        paymentMethods.push({ id, service, name, paymentInfo, imageUrl });
      }
      update.paymentMethods = paymentMethods;
    }
    res.json(
      await Settings.findOneAndUpdate({ key: "main" }, update, {
        upsert: true,
        new: true,
      }),
    );
  }),
);

const offeringFields = (b) => ({
  title: s(b.title, 100),
  kind: KINDS.includes(b.kind) ? b.kind : "video",
  description: s(b.description, 600),
  priceUsd: Math.max(0, num(b.priceUsd, 0)),
  active: !!b.active,
  sortOrder: Math.floor(num(b.sortOrder, 0)),
  slotsTotal: Math.max(0, Math.floor(num(b.slotsTotal, 0))),
  includesText: s(b.includesText, 200),
  collectShipping: !!b.collectShipping,
  shippingFeeUsd: Math.max(0, num(b.shippingFeeUsd, 0)),
  sizes: (Array.isArray(b.sizes) ? b.sizes : String(b.sizes || "").split(","))
    .map((x) => String(x).trim())
    .filter(Boolean)
    .slice(0, 12),
  isCustom: !!b.isCustom,
});

app.get(
  "/api/admin/offerings",
  auth,
  h(async (req, res) =>
    res.json(await Offering.find().sort({ sortOrder: 1, createdAt: 1 })),
  ),
);

app.post(
  "/api/admin/offerings",
  auth,
  h(async (req, res) => {
    const f = offeringFields(req.body || {});
    if (!f.title) return res.status(400).json({ error: "Add a title." });
    res.status(201).json(await Offering.create(f));
  }),
);

app.put(
  "/api/admin/offerings/:id",
  auth,
  h(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id))
      return res.status(404).json({ error: "Not found." });
    const o = await Offering.findById(req.params.id);
    if (!o) return res.status(404).json({ error: "Not found." });
    const f = offeringFields(req.body || {});
    if (!f.title) return res.status(400).json({ error: "Add a title." });
    if (f.slotsTotal > 0 && f.slotsTotal < o.slotsTaken)
      return res
        .status(400)
        .json({
          error: `Slots cannot go below the ${o.slotsTaken} already held.`,
        });
    o.set(f); // slotsTaken is never overwritten
    await o.save();
    res.json(o);
  }),
);

app.delete(
  "/api/admin/offerings/:id",
  auth,
  h(async (req, res) => {
    if (await Order.exists({ offering: req.params.id }))
      return res
        .status(409)
        .json({
          error: "This option has orders. Turn it off instead of deleting it.",
        });
    await Offering.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  }),
);

/* ---------- Static client (production) ---------- */
if (NODE_ENV === "production") {
  const dist = path.join(__dirname, "..", "client", "dist");
  app.use(express.static(dist));
  app.get(/^(?!\/api).*/, (req, res) =>
    res.sendFile(path.join(dist, "index.html")),
  );
}

/* ---------- Start ---------- */
async function seed() {
  if (await Offering.countDocuments()) return;
  const video = (title, description, sortOrder, extra = {}) => ({
    title,
    description,
    kind: "video",
    priceUsd: 90,
    sortOrder,
    ...extra,
  });
  await Offering.insertMany([
    video("Birthday video", "A personal birthday message from Cornell.", 1),
    video("Shoutout", "A shoutout for you, a friend or a team.", 2),
    video("Congratulations", "Celebrate a graduation, new job or big win.", 3),
    video(
      "Advice or question",
      "Ask Cornell a question and get a video answer.",
      4,
    ),
    video(
      "Custom video",
      "Describe exactly what you want. The team replies if they need to adjust it.",
      5,
      { isCustom: true },
    ),
    {
      title: "Live video call",
      description: "A short one-on-one video call with Cornell.",
      kind: "call",
      priceUsd: 225,
      sortOrder: 10,
      slotsTotal: 10,
    },
    {
      title: "Meet & greet",
      description:
        "Meet Cornell in person. The team confirms the date and place by email.",
      kind: "meet",
      priceUsd: 450,
      sortOrder: 20,
      slotsTotal: 10,
      includesText: "Includes a signed item",
    },
    // Merch starts hidden so nothing goes live until you set real prices and stock
    {
      title: "Signed photo",
      description: "A photo signed by Cornell, shipped to you.",
      kind: "merch",
      priceUsd: 60,
      sortOrder: 30,
      active: false,
      collectShipping: true,
      shippingFeeUsd: 10,
    },
    {
      title: "Signed T-shirt",
      description: "A T-shirt signed by Cornell, shipped to you.",
      kind: "merch",
      priceUsd: 120,
      sortOrder: 31,
      active: false,
      collectShipping: true,
      shippingFeeUsd: 10,
      sizes: ["S", "M", "L", "XL"],
    },
  ]);
  console.log("Seeded default offerings");
}

mongoose
  .connect(MONGO_URI)
  .then(async () => {
    await seed();
    await getSettings();
    app.listen(PORT, () => console.log(`API running on :${PORT}`));
  })
  .catch((e) => {
    console.error("MongoDB connection failed", e.message);
    process.exit(1);
  });
