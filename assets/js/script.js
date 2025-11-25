const listaTarefas = document.getElementById("lista-tarefas");

function limparListaTarefas() {
    listaTarefas.innerHTML = "";
}

function addItemTarefa(tarefa) {
    const botaoRemover = document.createElement("button");
    botaoRemover.style = "margin-left: 10px;";
    botaoRemover.textContent = "Remover";
    botaoRemover.dataset["id"] = tarefa["id"];
    botaoRemover.addEventListener("click", (e) => {
        e.target.parentElement.remove();
        deletarTarefa(e.target.dataset["id"]);
    });

    let descricaoTarefa = `
        <b>${tarefa.titulo}</b>
        <p>Descrição:  ${tarefa.descricao}</p>
        ${tarefa.concluida
            ? '<p>Data de Conclusão: ' + (new Date(tarefa.dataConclusao).toLocaleDateString()) + '</p>'
            : ''
        }
        <p>
            Status: ${tarefa.concluida
                ? '<span style="color: green; font-weight: bold;">[Concluída]</span>'
                : '<span style="color: orange; font-weight: bold;">[Pendente]</span>'}
        </p>
    `;

    const li = document.createElement("li");
    li.innerHTML = descricaoTarefa;
    li.appendChild(botaoRemover)

    
    listaTarefas.appendChild(li);
}

function carregarTarefas() {
    limparListaTarefas();
    api('Tarefas', 'GET').then(tarefas => {
        tarefas.forEach(tarefa => {
            addItemTarefa(tarefa);
        });
    })
    .catch(error => {
        exibirMensagemGeral("Erro ao carregar lista de tarefas. Tente novamente mais tarde.");
    });
}

function deletarTarefa(id) {
    api(`Tarefas/${id}`, 'DELETE')
    .finally(() => {
        exibirMensagemGeral("Tarefa removida com sucesso.", "green");
    });
}

function validarCampos() {
    let titulo = document.getElementById("titulo").value;
    let descricao = document.getElementById("descricao").value;
    let dataConclusao = document.getElementById("data-conclusao").value;
    let concluida = document.getElementById("concluida").checked;
    let idUsuario = 1;

    if (titulo.trim().length < 3) {
        exibirMensagem("titulo", "O título precisa ter no mínimo 3 caracteres.");
        return;
    }

    if (descricao.trim().length === 0) {
        exibirMensagem("descricao", "A descrição precisa ter no mínimo 3 caracteres.");
        return;
    }

    if (concluida) {
        if (dataConclusao.trim().length === 0) {
            exibirMensagem("data-conclusao", "A data de conclusão é obrigatória para tarefas concluídas.");
            return;
        }
    }

    return {
        titulo,
        descricao,
        dataConclusao,
        concluida,
        idUsuario
    };
}

function carregarFormTarefa(id) {
    const form = document.getElementById("form-tarefa");
    
    form.addEventListener("submit", (e) => {
        e.preventDefault();

        let {
            titulo,
            descricao,
            dataConclusao,
            concluida,
            idUsuario
        } = validarCampos();

        tarefa = {
            "titulo": titulo.trim(),
            "descricao": descricao.trim(),
            "detalhesTarefa": {
                "prioridade": 2,
                "notasAdicionais": ""
            },
            "concluida": concluida,
            "idUsuario": idUsuario
        };
        if (dataConclusao) {
            tarefa["dataConclusao"] = new Date(dataConclusao).toISOString();
        }

        if (!id) {
            api('Tarefas', 'POST', tarefa).then(response => {
                exibirMensagemGeral("Cadastro realizado com sucesso!", "green");
                carregarTarefas();
                form.reset();
            })
            .catch(error => {
                exibirMensagemGeral("Erro ao cadastrar tarefa. Tente novamente mais tarde.");
            });
        } else {
            api(`Tarefas/${id}`, 'PUT', tarefa).then(response => {
                exibirMensagemGeral("Tarefa alterada com sucesso!", "green");
                carregarTarefas();
            })
            .catch(error => {
                exibirMensagemGeral("Erro ao alterar tarefa. Tente novamente mais tarde.");
            });
        }
    });
}

function buscarTarefa(id) {
    api(`Tarefas/${id}`)
    .then(tarefa => {
        document.getElementById("titulo").value = tarefa.titulo;
        document.getElementById("descricao").value = tarefa.descricao;
        if (tarefa.concluida && tarefa.dataConclusao) {
            document.getElementById("data-conclusao").value = new Date(tarefa.dataConclusao).toISOString().split('T')[0];
        }
        document.getElementById("concluida").checked = tarefa.concluida;
    })
    .catch(error => {
        exibirMensagemGeral("Erro ao buscar tarefa. Tente novamente mais tarde.");
    });
}

document.addEventListener("DOMContentLoaded", async () => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("id");

    if (id) {
        buscarTarefa(id);
        document.getElementById("criar-tarefa").style = "display: none";
        document.getElementById("alterar-tarefa").style = "";
    } else {
        document.getElementById("criar-tarefa").style = "";
        document.getElementById("alterar-tarefa").style = "display: none";
    }

    carregarTarefas();
    carregarFormTarefa(id);
});

const exibirMensagemGeral = (texto, cor="red") => {
    const msg = document.getElementById("mensagem");
    msg.textContent = texto;
    msg.style.color  = cor;
}

const exibirMensagem = (id, texto, tipo = "error") => {
    const input = document.getElementById(id);
    const msg = document.querySelector(`[data-error-for="${id}"]`);

    if (tipo === "reset") {
        msg.textContent = "";
        input.style.borderColor = "";
        return;
    }

    msg.textContent = texto;
    msg.style.fontSize = "0.9rem";
    msg.style.marginTop = "2px";

    if (tipo === "error") {
        msg.style.color = "red";
        input.style.borderColor = "red";
    } else if (tipo === "success") {
        msg.style.color = "green";
        input.style.borderColor = "green";
    }
}

async function api(endpoint, method = "GET", body = undefined, headers = {}) {
    let params = {
        method: method,
        headers: {
            "Content-Type": "application/json",
            ...headers
        },
    };

    if (typeof body !== "undefined") {
        params["body"] = JSON.stringify(body);
    }

    const resposta = await fetch(`http://localhost:5293/api/${endpoint}`, params);
    const dados = await resposta.json();
    return dados;
}