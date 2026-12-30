import InvoicePrintLayout from "./InvoicePrintLayout";

const ThermalReceipt = ({ invoice, onPrintComplete }) => {
  return (
    <div className="max-w-sm mx-auto">
      <InvoicePrintLayout
        invoice={invoice}
        format="thermal"
        onPrintComplete={onPrintComplete}
      />
    </div>
  );
};

export default ThermalReceipt;
