import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-hot-toast";

export default function PaymentSuccess() {
  const navigate = useNavigate();
  const [params] = useSearchParams();

  useEffect(() => {
    toast.success("Réservation confirmée avec succès");

    const t = setTimeout(() => {
      navigate("/");
    }, 2000);

    return () => clearTimeout(t);
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-base-200">
      <div className="text-center">
        <h1 className="text-3xl font-black text-primary">
          Paiement réussi
        </h1>
        <p className="mt-2 opacity-60">
          Redirection vers l'accueil...
        </p>
      </div>
    </div>
  );
}