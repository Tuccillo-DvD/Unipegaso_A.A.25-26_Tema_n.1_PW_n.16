import { HeartPulse } from "lucide-react";

function Logo({ compatto = false }) {
    return (
        <div className="logo">
            <div className="logo-icona">
                <HeartPulse size={30} aria-hidden="true" />
            </div>

            {!compatto && (
                <div className="logo-testo">
                    <span className="logo-titolo">
                        Piattaforma CPD PIO X
                    </span>

                    <span className="logo-sottotitolo">
                        Centro Polidiagnostico Pio X
                    </span>
                </div>
            )}
        </div>
    );
}

export default Logo;
