// src/pages/Login/components/SocialButtons.tsx
import { Button } from "@/components/ui/button";

const SocialButtons = () => {
  return (
    <>
      <div className="relative my-4">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-card px-2 text-muted-foreground">Or continue with</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Button variant="outline" type="button">
          Google
        </Button>
        <Button variant="outline" type="button">
          Microsoft
        </Button>
      </div>
    </>
  );
};

export default SocialButtons;

