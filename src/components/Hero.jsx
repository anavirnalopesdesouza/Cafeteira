export default function Hero() { return (<section className="hero" id="home" aria-labelledby="heroTitle">
            <div className="shell hero-content">
                <p className="eyebrow">Um bom dia começa aqui</p>
                <h1 id="heroTitle">Uma pausa<br />com gosto de <em>agora.</em></h1>
                <p className="hero-copy">Café brasileiro, comida feita com cuidado e um lugar para deixar o tempo passar mais devagar.</p>
                <div className="hero-actions">
                    <a className="button-primary" href="#menu">Conheça o cardápio <i className="fa-solid fa-arrow-right" aria-hidden="true"></i></a>
                    <a className="text-link" href="#stories">A casa por dentro <i className="fa-solid fa-arrow-right" aria-hidden="true"></i></a>
                </div>
            </div>
        </section>); }
