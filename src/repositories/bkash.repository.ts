import type { PrismaClient, AgreementStatus, PaymentStatus } from "@prisma/client";

export class BkashRepository {
  constructor(private readonly prisma: PrismaClient) {}

  createAgreementRecord(input: {
    payerReference: string;
    paymentID: string;
    bkashURL: string;
    callbackURL: string;
    merchantInvoiceNumber: string;
    amount: string;
    rawCreateResponse: unknown;
  }) {
    return this.prisma.bkashAgreement.create({
      data: {
        payerReference: input.payerReference,
        paymentID: input.paymentID,
        bkashURL: input.bkashURL,
        callbackURL: input.callbackURL,
        merchantInvoiceNumber: input.merchantInvoiceNumber,
        amount: input.amount,
        rawCreateResponse: input.rawCreateResponse as never,
      },
    });
  }

  findAgreementByPaymentId(paymentID: string) {
    return this.prisma.bkashAgreement.findUnique({ where: { paymentID } });
  }

  findAgreementByAgreementId(agreementID: string) {
    return this.prisma.bkashAgreement.findUnique({ where: { agreementID } });
  }

  updateAgreementStatus(
    paymentID: string,
    input: { status: AgreementStatus; agreementID?: string; rawExecuteResponse?: unknown },
  ) {
    return this.prisma.bkashAgreement.update({
      where: { paymentID },
      data: {
        status: input.status,
        agreementID: input.agreementID,
        rawExecuteResponse: input.rawExecuteResponse as never,
      },
    });
  }

  createPaymentRecord(input: {
    agreementRowId: string;
    agreementID: string;
    paymentID: string;
    merchantInvoiceNumber: string;
    amount: string;
    bkashURL: string;
    callbackURL: string;
    rawCreateResponse: unknown;
  }) {
    return this.prisma.bkashPayment.create({
      data: {
        agreementRowId: input.agreementRowId,
        agreementID: input.agreementID,
        paymentID: input.paymentID,
        merchantInvoiceNumber: input.merchantInvoiceNumber,
        amount: input.amount,
        bkashURL: input.bkashURL,
        callbackURL: input.callbackURL,
        rawCreateResponse: input.rawCreateResponse as never,
      },
    });
  }

  findPaymentByPaymentId(paymentID: string) {
    return this.prisma.bkashPayment.findUnique({ where: { paymentID } });
  }

  updatePaymentStatus(
    paymentID: string,
    input: { status: PaymentStatus; trxID?: string; rawExecuteResponse?: unknown },
  ) {
    return this.prisma.bkashPayment.update({
      where: { paymentID },
      data: {
        status: input.status,
        trxID: input.trxID,
        rawExecuteResponse: input.rawExecuteResponse as never,
      },
    });
  }
}