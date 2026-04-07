let answers = {};
let chart;
let firstLoad = true;

let currentIndex = 0; // controla qual pergunta tá no gráfico
let lastSwitch = 0;   // tempo da última troca
const SWITCH_TIME = 5000; // 5 segundos

function selectOption(q, op, el) {
    answers[q] = op;

    document.querySelectorAll(`[data-q='${q}']`).forEach(btn => {
        btn.classList.remove("selected");
    });

    el.classList.add("selected");
}

function submitAnswers() {
    fetch('/submit', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(answers)
    })
    .then(res => res.json())
    .then(data => alert(data.status === "ok" ? "Enviado!" : data.msg));
}

function loadResults() {
    fetch('/api/resultados')
    .then(res => res.json())
    .then(resp => {

        document.getElementById("totalUsers").innerText =
            `👥 ${resp.total_usuarios} pessoas participaram`;

        if (!resp.dados || resp.dados.length === 0) return;

        // 🔥 CONTROLE DE TROCA SUAVE
        let now = Date.now();
        if (now - lastSwitch > SWITCH_TIME) {
            currentIndex = (currentIndex + 1) % resp.dados.length;
            lastSwitch = now;
        }

        let perguntaAtual = resp.dados[currentIndex];

        let labels = perguntaAtual.opcoes.map(o => o.nome);
        let values = perguntaAtual.opcoes.map(o => o.votos);

        // 🔥 GRÁFICO SUAVE (SEM RESET)
        if (!chart) {
            chart = new Chart(document.getElementById("chart"), {
                type: "bar",
                data: {
                    labels: labels,
                    datasets: [{
                        label: perguntaAtual.pergunta,
                        data: values,
                        backgroundColor: [
                            "#ff00ff",
                            "#9b5cff",
                            "#c77dff"
                        ],
                        borderRadius: 10
                    }]
                },
                options: {
                    animation: {
                        duration: 800
                    },
                    plugins: {
                        legend: {
                            labels: { color: "#fff" }
                        }
                    },
                    scales: {
                        x: { ticks: { color: "#fff" } },
                        y: { ticks: { color: "#fff" } }
                    }
                }
            });
        } else {
            chart.data.labels = labels;
            chart.data.datasets[0].data = values;
            chart.data.datasets[0].label = perguntaAtual.pergunta;
            chart.update();
        }

        // ---------------- RESULTADOS ----------------

        const container = document.getElementById("results");

        if (firstLoad) {
            container.innerHTML = "";

            resp.dados.forEach(q => {
                let card = document.createElement("div");
                card.className = "card";

                let title = document.createElement("h2");
                title.innerText = q.pergunta;
                card.appendChild(title);

                q.opcoes.forEach(op => {
                    let wrap = document.createElement("div");

                    let text = document.createElement("p");
                    text.className = "texto";

                    let bar = document.createElement("div");
                    bar.className = "bar";

                    let fill = document.createElement("div");
                    fill.className = "fill";

                    bar.appendChild(fill);
                    wrap.appendChild(text);
                    wrap.appendChild(bar);

                    card.appendChild(wrap);
                });

                container.appendChild(card);
            });

            firstLoad = false;
        }

        let cards = container.querySelectorAll(".card");

        resp.dados.forEach((q, i) => {
            let max = Math.max(...q.opcoes.map(o => o.votos));
            let wraps = cards[i].children;

            q.opcoes.forEach((op, j) => {
                let wrap = wraps[j + 1];
                let text = wrap.querySelector(".texto");
                let fill = wrap.querySelector(".fill");

                text.innerText = `${op.nome} - ${op.porcentagem}% (${op.votos})`;
                fill.style.width = op.porcentagem + "%";

                fill.classList.remove("top");
                if (op.votos === max && max > 0) {
                    fill.classList.add("top");
                }
            });
        });

    });
}

window.onload = () => {
    loadResults();
    setInterval(loadResults, 2000); // atualiza dados (rápido)
};
