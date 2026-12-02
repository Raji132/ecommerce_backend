const AppError = require("./AppError");

const extractFieldFromConstraint = (error) => {
  try {
    const msg =
      error.meta?.driverAdapterError?.cause?.originalMessage ||
      error.meta?.target;
    if (Array.isArray(msg)) return msg.join(", ");
    if (typeof msg === "string") {
      const match = msg.match(/"_?(.*?)_(.*?)_key"|constraint "([^"]+)"/i);
      return match?.[2] || match?.[3] || msg;
    }
    return null;
  } catch {
    return null;
  }
};

const catchAsyncPrismaError = (error) => {
  console.error("Prisma / Service Error:", error);

  if (error instanceof AppError) {
    return error;
  }

  if (error?.name === "PrismaClientKnownRequestError" || error?.code?.startsWith?.("P")) {
    switch (error.code) {
      case "P2002": {
        const field = extractFieldFromConstraint(error) || "unique field";
        return new AppError(`Duplicate value for ${field}`, 409);
      }
      case "P2003":
        return new AppError("Invalid reference / foreign key constraint failed", 400);
      case "P2025":
        return new AppError("Record not found", 404);
      case "P2014":
        return new AppError("Relation violation", 400);
      case "P2000":
        return new AppError("Input value too long", 400);
      case "P2004":
        return new AppError("Input violates database validation constraint", 400);
      default:
        return new AppError("Database operation error", 500);
    }
  }

  if (error?.name === "PrismaClientValidationError") {
    const match = error.message?.match(/Argument `[^`]+` is missing\./);
    return new AppError(
      match?.[0] || "Invalid request data. Please check required fields.",
      400
    );
  }

  return error;
};

module.exports = catchAsyncPrismaError;
