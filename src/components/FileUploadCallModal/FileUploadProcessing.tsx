import { Progress } from "@/components/ui/progress";

export const FileUploadProcessing = ({ progress }: { progress: number }) => (
  <div className="text-center py-12">
    <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-500 mx-auto mb-4"></div>
    <h3 className="text-xl font-bold text-gray-800 mb-2">Processing...</h3>
    <p className="text-gray-600 mb-6">Simulating upload & analysis...</p>

    <div className="max-w-md mx-auto">
      <Progress value={progress} className="h-2 mb-4" />
      <p className="text-sm text-gray-500">{progress}% complete</p>
    </div>

    <div className="mt-6 space-y-2 text-sm text-gray-500">
      <p>✓ Processing audio</p>
      <p>✓ Simulating transcript</p>
      <p>✓ Fake speaker detection</p>
      <p>✓ (Frontend mock) insights</p>
      <p>✓ Creating mock analytics</p>
    </div>
  </div>
);

