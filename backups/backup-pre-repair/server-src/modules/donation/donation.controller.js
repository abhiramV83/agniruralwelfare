import { Pledge } from "../../models.js";
import { PaymentReceipt } from "../receipt/receipt.models.js";

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

export function getIstTimeBoundaries() {
  const now = new Date();
  const istNow = new Date(now.getTime() + IST_OFFSET_MS);

  const istYear = istNow.getUTCFullYear();
  const istMonth = istNow.getUTCMonth();
  const istDate = istNow.getUTCDate();
  const istDay = istNow.getUTCDay(); // 0 = Sun, 1 = Mon ...

  // Start of Today in IST -> converted to UTC
  const todayStartUtc = new Date(Date.UTC(istYear, istMonth, istDate, 0, 0, 0) - IST_OFFSET_MS);

  // Start of Week in IST (Monday = 1, Sunday = 0)
  const daysSinceMonday = (istDay + 6) % 7;
  const weekStartUtc = new Date(todayStartUtc.getTime() - daysSinceMonday * 24 * 60 * 60 * 1000);

  // Start of Month in IST
  const monthStartUtc = new Date(Date.UTC(istYear, istMonth, 1, 0, 0, 0) - IST_OFFSET_MS);

  // Start of Year in IST
  const yearStartUtc = new Date(Date.UTC(istYear, 0, 1, 0, 0, 0) - IST_OFFSET_MS);

  return { now, todayStartUtc, weekStartUtc, monthStartUtc, yearStartUtc };
}

export async function adminGetDonationOverview(_req, res) {
  const { todayStartUtc, weekStartUtc, monthStartUtc, yearStartUtc } = getIstTimeBoundaries();

  // All pledges
  const allPledges = await Pledge.find().sort({ createdAt: -1 }).lean();

  let totalDonations = allPledges.length;
  let totalSuccessfulAmount = 0;
  let successfulCount = 0;
  let pendingCount = 0;
  let failedCount = 0;
  const uniqueEmails = new Set();
  const verifiedEmails = new Set();

  for (const p of allPledges) {
    if (p.email) uniqueEmails.add(p.email.toLowerCase().trim());
    const isVerified = p.verified === true || p.paymentStatus === "Payment Successful";
    const isFailed = p.paymentStatus === "Failed" || p.paymentStatus === "Cancelled" || p.paymentStatus === "Rejected";

    if (isVerified) {
      successfulCount++;
      totalSuccessfulAmount += Number(p.amount || 0);
      if (p.email) verifiedEmails.add(p.email.toLowerCase().trim());
    } else if (isFailed) {
      failedCount++;
    } else {
      pendingCount++;
    }
  }

  // --- Today Breakdown ---
  const todayPledges = allPledges.filter((p) => new Date(p.createdAt || p.paidAt) >= todayStartUtc);
  let todaySuccessfulAmount = 0;
  let todaySuccessCount = 0;
  const todayDonors = new Set();
  todayPledges.forEach((p) => {
    if (p.verified || p.paymentStatus === "Payment Successful") {
      todaySuccessfulAmount += Number(p.amount || 0);
      todaySuccessCount++;
      if (p.email) todayDonors.add(p.email.toLowerCase());
    }
  });

  // --- Weekly Breakdown (Day-wise for 7 days) ---
  const weekPledges = allPledges.filter((p) => new Date(p.createdAt || p.paidAt) >= weekStartUtc);
  let weekSuccessfulAmount = 0;
  let weekSuccessCount = 0;
  const weekDonors = new Set();

  const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const dayWiseTotals = dayNames.map((name, idx) => ({
    day: name,
    dayIndex: idx,
    totalAmount: 0,
    count: 0,
  }));

  weekPledges.forEach((p) => {
    const isSuccess = p.verified || p.paymentStatus === "Payment Successful";
    if (isSuccess) {
      weekSuccessfulAmount += Number(p.amount || 0);
      weekSuccessCount++;
      if (p.email) weekDonors.add(p.email.toLowerCase());

      const istDate = new Date(new Date(p.paidAt || p.createdAt).getTime() + IST_OFFSET_MS);
      const dayIdx = (istDate.getUTCDay() + 6) % 7;
      if (dayWiseTotals[dayIdx]) {
        dayWiseTotals[dayIdx].totalAmount += Number(p.amount || 0);
        dayWiseTotals[dayIdx].count += 1;
      }
    }
  });

  // --- Monthly Breakdown (Date-wise) ---
  const monthPledges = allPledges.filter((p) => new Date(p.createdAt || p.paidAt) >= monthStartUtc);
  let monthSuccessfulAmount = 0;
  let monthSuccessCount = 0;
  const monthDonors = new Set();
  const dateWiseMap = {};

  monthPledges.forEach((p) => {
    const isSuccess = p.verified || p.paymentStatus === "Payment Successful";
    if (isSuccess) {
      monthSuccessfulAmount += Number(p.amount || 0);
      monthSuccessCount++;
      if (p.email) monthDonors.add(p.email.toLowerCase());

      const istDate = new Date(new Date(p.paidAt || p.createdAt).getTime() + IST_OFFSET_MS);
      const dayNum = istDate.getUTCDate();
      if (!dateWiseMap[dayNum]) {
        dateWiseMap[dayNum] = { day: dayNum, totalAmount: 0, count: 0 };
      }
      dateWiseMap[dayNum].totalAmount += Number(p.amount || 0);
      dateWiseMap[dayNum].count += 1;
    }
  });

  const dateWiseTotals = Object.values(dateWiseMap).sort((a, b) => a.day - b.day);

  // --- Yearly Breakdown (Month-wise) ---
  const yearPledges = allPledges.filter((p) => new Date(p.createdAt || p.paidAt) >= yearStartUtc);
  let yearSuccessfulAmount = 0;
  let yearSuccessCount = 0;
  const yearDonors = new Set();

  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const monthWiseTotals = monthNames.map((m, idx) => ({
    month: m,
    monthIndex: idx,
    totalAmount: 0,
    count: 0,
  }));

  yearPledges.forEach((p) => {
    const isSuccess = p.verified || p.paymentStatus === "Payment Successful";
    if (isSuccess) {
      yearSuccessfulAmount += Number(p.amount || 0);
      yearSuccessCount++;
      if (p.email) yearDonors.add(p.email.toLowerCase());

      const istDate = new Date(new Date(p.paidAt || p.createdAt).getTime() + IST_OFFSET_MS);
      const mIdx = istDate.getUTCMonth();
      if (monthWiseTotals[mIdx]) {
        monthWiseTotals[mIdx].totalAmount += Number(p.amount || 0);
        monthWiseTotals[mIdx].count += 1;
      }
    }
  });

  res.json({
    success: true,
    overview: {
      totalDonations,
      totalSuccessfulAmount,
      successfulCount,
      pendingCount,
      failedCount,
      uniqueDonorsCount: uniqueEmails.size,
      uniqueSuccessfulDonorsCount: verifiedEmails.size,
    },
    today: {
      totalSuccessfulAmount: todaySuccessfulAmount,
      donationCount: todaySuccessCount,
      donorsCount: todayDonors.size,
      recentRecords: todayPledges.slice(0, 10),
    },
    week: {
      totalSuccessfulAmount: weekSuccessfulAmount,
      donationCount: weekSuccessCount,
      donorsCount: weekDonors.size,
      dayWiseTotals,
      records: weekPledges.slice(0, 15),
    },
    month: {
      totalSuccessfulAmount: monthSuccessfulAmount,
      donationCount: monthSuccessCount,
      donorsCount: monthDonors.size,
      dateWiseTotals,
      records: monthPledges.slice(0, 20),
    },
    year: {
      totalSuccessfulAmount: yearSuccessfulAmount,
      donationCount: yearSuccessCount,
      donorsCount: yearDonors.size,
      monthWiseTotals,
      records: yearPledges.slice(0, 25),
    },
  });
}

export async function adminGetDonationsList(req, res) {
  const {
    period = "all",
    startDate,
    endDate,
    status = "all",
    purpose = "all",
    search = "",
    page = 1,
    limit = 20,
  } = req.query;

  const query = {};

  // Period / Date filter
  const { todayStartUtc, weekStartUtc, monthStartUtc, yearStartUtc } = getIstTimeBoundaries();
  if (period === "today") {
    query.createdAt = { $gte: todayStartUtc };
  } else if (period === "week" || period === "this_week") {
    query.createdAt = { $gte: weekStartUtc };
  } else if (period === "month" || period === "this_month") {
    query.createdAt = { $gte: monthStartUtc };
  } else if (period === "year" || period === "this_year") {
    query.createdAt = { $gte: yearStartUtc };
  } else if (period === "custom" && (startDate || endDate)) {
    query.createdAt = {};
    if (startDate) query.createdAt.$gte = new Date(startDate);
    if (endDate) {
      const e = new Date(endDate);
      e.setHours(23, 59, 59, 999);
      query.createdAt.$lte = e;
    }
  }

  // Payment Status filter
  if (status === "verified" || status === "success" || status === "paid") {
    query.$or = [{ verified: true }, { paymentStatus: "Payment Successful" }];
  } else if (status === "pending") {
    query.verified = { $ne: true };
    query.paymentStatus = { $nin: ["Failed", "Cancelled", "Rejected"] };
  } else if (status === "failed") {
    query.paymentStatus = { $in: ["Failed", "Cancelled", "Rejected"] };
  }

  // Purpose filter
  if (purpose && purpose !== "all") {
    query.purpose = new RegExp(purpose.trim(), "i");
  }

  // Text search
  if (search && search.trim()) {
    const rx = new RegExp(search.trim(), "i");
    query.$or = [
      { fullName: rx },
      { email: rx },
      { phone: rx },
      { reference: rx },
      { transactionId: rx },
      { receiptNumber: rx },
    ];
  }

  const p = Math.max(1, parseInt(page, 10) || 1);
  const l = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));

  const [records, total] = await Promise.all([
    Pledge.find(query)
      .sort({ createdAt: -1 })
      .skip((p - 1) * l)
      .limit(l)
      .lean(),
    Pledge.countDocuments(query),
  ]);

  res.json({
    success: true,
    records,
    pagination: {
      page: p,
      limit: l,
      total,
      pages: Math.ceil(total / l) || 1,
    },
  });
}

export async function adminGetDonationDetails(req, res) {
  const { id } = req.params;
  const pledge = await Pledge.findOne({
    $or: [{ _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }, { reference: id }],
  }).lean();

  if (!pledge) {
    return res.status(404).json({ message: "Donation record not found." });
  }

  // Find linked receipt if available
  const receipt = await PaymentReceipt.findOne({
    $or: [
      { paymentId: pledge.reference },
      { receiptNumber: pledge.receiptNumber },
      { transactionId: pledge.transactionId },
    ],
  }).lean();

  res.json({
    success: true,
    donation: {
      ...pledge,
      receiptDetails: receipt || null,
      receiptDownloadUrl: receipt
        ? `/api/receipts/${encodeURIComponent(receipt.receiptNumber)}/download`
        : null,
    },
  });
}
