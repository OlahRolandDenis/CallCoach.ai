import { Button } from "@/components/ui/button";
import { Mic } from "lucide-react";

export function DashboardHero({
  userName,
  openRecordModal,
  openUploadModal,
}: {
  userName: string;
  openRecordModal: () => void;
  openUploadModal: () => void;
}) {
  return (
    <div className="bg-hero-gradient rounded-2xl p-8 mb-8 shadow-card-lg text-white">
      <h1 className="text-4xl font-bold mb-2">
        Welcome back, {userName}!
      </h1>
      <p className="text-white/90 mb-6">Ready to coach your next sales call?</p>

      <div className="flex flex-wrap gap-4">
        <Button
          variant="hero"
          size="lg"
          className="bg-white text-primary hover:bg-white/90"
          onClick={openRecordModal}
        >
          <Mic className="mr-2" />
          Record Call
        </Button>

        <Button
          variant="hero"
          size="lg"
          className="bg-white text-primary hover:bg-white/90"
          onClick={openUploadModal}
        >
          Upload Call
        </Button>
      </div>
    </div>
  );
}

