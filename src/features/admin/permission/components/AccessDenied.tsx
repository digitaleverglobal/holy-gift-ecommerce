import { Shield, ArrowLeft, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface AccessDeniedProps {
  title?: string;
  description?: string;
  onGoBack?: () => void;
  showContactSupport?: boolean;
}

export function AccessDenied({
  title = "Access Denied",
  description = "You don't have permission to view this page. Please contact your administrator if you believe this is an error.",
  onGoBack = () => {
    window.history.back();
  },
  showContactSupport = true,
}: AccessDeniedProps) {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-4">
      <Card className="w-full max-w-md border-0 bg-white/50">
        <CardContent className="pt-8 pb-6">
          <div className="text-center space-y-6">
            {/* Icon */}
            <div className="mx-auto w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center">
              <Shield className="h-8 w-8 text-destructive" />
            </div>

            {/* Content */}
            <div className="space-y-3">
              <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                {title}
              </h1>
              <p className="text-sm text-muted-foreground leading-relaxed px-2">
                {description}
              </p>
            </div>

            {/* Actions */}
            <div className="flex flex-col  justify-center  sm:flex-row gap-3 pt-2">
              {onGoBack && (
                <Button
                  variant="outline"
                  onClick={onGoBack}
                  className="flex items-center gap-2"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Go Back
                </Button>
              )}
              {showContactSupport && (
                <Button
                  variant="default"
                  className="flex items-center gap-2"
                  onClick={() =>
                    (window.location.href = "mailto:support@company.com")
                  }
                >
                  <Mail className="h-4 w-4" />
                  Contact Support
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
