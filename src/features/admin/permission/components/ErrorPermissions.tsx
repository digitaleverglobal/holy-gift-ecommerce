import { AlertTriangle, RefreshCw, Home } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface ErrorPageProps {
  title?: string;
  description?: string;
  error?: Error | string;
  onRetry?: () => void;
  onGoHome?: () => void;
  showErrorDetails?: boolean;
}

const ErrorSVG = () => (
  <motion.svg
    width="200"
    height="200"
    viewBox="0 0 200 200"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    initial={{ scale: 0.8, opacity: 0 }}
    animate={{ scale: 1, opacity: 1 }}
    transition={{ duration: 0.6, ease: "easeOut" }}
  >
    {/* Background circle with gradient */}
    <motion.circle
      cx="100"
      cy="100"
      r="90"
      fill="url(#errorGradient)"
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      transition={{ duration: 0.8, delay: 0.2 }}
    />

    {/* Warning triangle */}
    <motion.path
      d="M100 40L140 120H60L100 40Z"
      fill="#f59e0b"
      stroke="#d97706"
      strokeWidth="2"
      initial={{ scale: 0, rotate: -180 }}
      animate={{ scale: 1, rotate: 0 }}
      transition={{ duration: 0.6, delay: 0.4 }}
    />

    {/* Exclamation mark */}
    <motion.rect
      x="97"
      y="65"
      width="6"
      height="30"
      rx="3"
      fill="white"
      initial={{ scaleY: 0 }}
      animate={{ scaleY: 1 }}
      transition={{ duration: 0.4, delay: 0.8 }}
    />
    <motion.circle
      cx="100"
      cy="105"
      r="4"
      fill="white"
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      transition={{ duration: 0.3, delay: 1 }}
    />

    {/* Glitch lines */}
    {[...Array(4)].map((_, i) => (
      <motion.rect
        key={i}
        x={30 + i * 35}
        y={140 + i * 5}
        width={20 + i * 5}
        height="2"
        fill="#ef4444"
        initial={{ scaleX: 0, opacity: 0 }}
        animate={{
          scaleX: [0, 1, 0.8, 1],
          opacity: [0, 1, 0.7, 1],
        }}
        transition={{
          duration: 1.5,
          delay: 1.2 + i * 0.1,
          repeat: Infinity,
          repeatType: "reverse",
        }}
      />
    ))}

    {/* Floating error symbols */}
    {[...Array(5)].map((_, i) => (
      <motion.text
        key={i}
        x={40 + i * 30}
        y={30 + (i % 2) * 15}
        fontSize="12"
        fill="#ef4444"
        fontFamily="monospace"
        initial={{ opacity: 0, y: 5 }}
        animate={{
          opacity: [0, 0.8, 0],
          y: [5, -5, 5],
        }}
        transition={{
          duration: 2,
          delay: 1.5 + i * 0.3,
          repeat: Infinity,
          repeatType: "reverse",
        }}
      >
        {["404", "500", "ERR", "!", "?"][i]}
      </motion.text>
    ))}

    <defs>
      <linearGradient id="errorGradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#fef3c7" />
        <stop offset="50%" stopColor="#fed7aa" />
        <stop offset="100%" stopColor="#fecaca" />
      </linearGradient>
    </defs>
  </motion.svg>
);

export function ErrorPermissions({
  title = "Something went wrong",
  description = "We encountered an unexpected error. Please try again or contact support if the problem persists.",
  error,
  onRetry,
  onGoHome,
  showErrorDetails = false,
}: ErrorPageProps) {
  const errorMessage = error instanceof Error ? error.message : error;

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-lg"
      >
        <Card className="border-orange-200 dark:border-orange-900 shadow-xl">
          <CardContent className="pt-8 pb-8">
            <div className="text-center space-y-8">
              {/* SVG Illustration */}
              <div className="flex justify-center">
                <ErrorSVG />
              </div>

              {/* Content */}
              <motion.div
                className="space-y-4"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.6, delay: 0.3 }}
              >
                <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                  {title}
                </h1>
                <p className="text-muted-foreground leading-relaxed max-w-md mx-auto">
                  {description}
                </p>
              </motion.div>

              {/* Error Details */}
              {showErrorDetails && errorMessage && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  transition={{ duration: 0.4, delay: 0.5 }}
                >
                  <Alert className="text-left border-orange-200 dark:border-orange-800 bg-orange-50 dark:bg-orange-950/20">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription className="text-xs font-mono break-all">
                      {errorMessage}
                    </AlertDescription>
                  </Alert>
                </motion.div>
              )}

              {/* Actions */}
              <motion.div
                className="flex flex-col sm:flex-row gap-3 justify-center pt-4"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.6 }}
              >
                {onRetry && (
                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <Button
                      variant="default"
                      onClick={onRetry}
                      className="flex items-center gap-2 min-w-[120px] bg-orange-600 hover:bg-orange-700"
                    >
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{
                          duration: 2,
                          repeat: Infinity,
                          ease: "linear",
                        }}
                      >
                        <RefreshCw className="h-4 w-4" />
                      </motion.div>
                      Try Again
                    </Button>
                  </motion.div>
                )}
                {onGoHome && (
                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <Button
                      variant="outline"
                      onClick={onGoHome}
                      className="flex items-center gap-2 min-w-[120px]"
                    >
                      <Home className="h-4 w-4" />
                      Dashboard
                    </Button>
                  </motion.div>
                )}
              </motion.div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
