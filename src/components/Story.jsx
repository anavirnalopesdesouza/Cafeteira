export default function Story() { return (<section className="story-section" id="stories" aria-labelledby="storyTitle">
            <div className="shell story-layout">
                <div className="story-photo" role="img" aria-label="Interior acolhedor de uma cafeteria"></div>
                <div className="story-copy">
                    <p className="section-kicker">Uma casa imaginada, no nosso ritmo</p>
                    <h2 className="section-title" id="storyTitle">Um lugar para chamar de seu.</h2>
                    <p>O Aroma & Tempo nasceu da vontade de servir café bom sem cerimônia. Hoje, escolhemos grãos de pequenos produtores brasileiros e preparamos cada xícara com atenção, do primeiro cheiro ao último gole.</p>
                    <a className="text-link" href="#visit">Venha conhecer <i className="fa-solid fa-arrow-right" aria-hidden="true"></i></a>
                </div>
            </div>
        </section>); }