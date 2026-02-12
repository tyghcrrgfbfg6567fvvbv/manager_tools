import { Link } from "wouter";
import { AlertCircle } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gray-50">
      <div className="glass-panel p-8 rounded-2xl max-w-md w-full text-center">
        <div className="mb-4 flex justify-center">
          <AlertCircle className="h-16 w-16 text-destructive/50" />
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">404 Page Not Found</h1>
        <p className="text-gray-500 mb-6">
          The page you are looking for does not exist or has been moved.
        </p>
        <Link href="/">
          <button className="w-full btn-primary">
            Return to Dashboard
          </button>
        </Link>
      </div>
    </div>
  );
}
