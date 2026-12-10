import TemplatePicker from "@/components/editor/TemplatePicker";

export default function NewPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-8">
        <p className="text-sm font-medium text-green-700">Create new page</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">Choose how you want to build</h1>
        <p className="mt-2 text-gray-600">
          Use a ready template for the fastest start, or choose HTML advanced mode if you already have code.
        </p>
      </div>
      <TemplatePicker />
    </div>
  );
}
