import { Router } from "express";
import { Transaction, toTransactionDto } from "../models/transaction.model.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import { validate } from "../middleware/validate.js";
import { adminTransactionsQuerySchema } from "../validators/payment.validator.js";
import { buildPaginationMeta, escapeRegExp, getPagination } from "../utils/service-query.js";

const router = Router();

router.use(authenticate, authorize("admin"));

router.get("/", validate(adminTransactionsQuerySchema, "query"), async (req, res) => {
  const query = req.validated.query;
  const filter = {};

  if (query.search) {
    const pattern = new RegExp(escapeRegExp(query.search), "i");
    filter.$or = [
      { customerName: pattern },
      { customerEmail: pattern },
      { serviceName: pattern },
    ];
  }

  const { skip, limit, page } = getPagination(query);

  const [total, transactions] = await Promise.all([
    Transaction.countDocuments(filter),
    Transaction.find(filter).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit),
  ]);

  res.status(200).json({
    success: true,
    message: "Transactions retrieved successfully.",
    data: {
      transactions: transactions.map(toTransactionDto),
      pagination: buildPaginationMeta({ page, limit, total }),
    },
  });
});

export default router;
