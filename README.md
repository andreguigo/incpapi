![Vollunteer](https://raw.githubusercontent.com/andreguigo/incp/refs/heads/main/public/volunteer.png)

# Volunteer Api

O código deste respositório é uma web api desenvolvida para o registro de voluntários em diversas áreas de atividades da INCP.

**INCP** é a sigla para Igreja do Nazareno Central de Paulista - PE.

## Construção

### Pré requisitos
* Node
* Cloudinary
* MongoDB

###### Outros pacotes na aplicação
* Express
* Formidable
* Mongoose

### Banco de dados e migrations

Os dados são não relacionais e aqui aramazenados em MongoDB Cloud utilizando o pacote `Mongoose`.

### Git e/ou Versionamento
`main` - branch de versão publicada.

_Aqui não há necessidade de uma branch para homologação ou outras situações por se tratar de uma aplicação de laboratório_.

#### Contribuições são bem-vindas! 
Se quiser adicionar novas funcionalidades, corrigir bugs ou melhorar a documentação:

1. Fork este repositório
2. Crie uma nova branch
```bash
    git checkout -b feature/nova-funcionalidade
```
3. Faça suas alterações e commit
4. Abra um Pull Request

## Execução

Certifique-se que você está na raíz do projeto `volunteer` e execute o comando abaixo para instalar as dependências:

```bash
    npm install
```
logo após, execute o projeto:

```bash
    node server.js
```

## Configuração e segurança

Copie `.env.example` para `.env` e defina, no mínimo, `MONGODB_URI`, um `JWT_SECRET_KEY` aleatório com 32 ou mais caracteres, as credenciais do Cloudinary e `CORS_ORIGINS` com a origem exata do frontend. Sem `CORS_ORIGINS`, navegadores de outras origens não conseguem chamar a API.

A listagem, a consulta e a exportação de voluntários exigem um usuário com função `ADMIN`. A criação de contas também é administrativa e sempre cria usuários comuns; o primeiro administrador deve ser criado pelo terminal:

```bash
ADMIN_USERNAME=admin ADMIN_PASSWORD='uma-senha-forte-com-12-ou-mais-caracteres' npm run create-admin
```

Não coloque a senha real no histórico do terminal em ambientes compartilhados; prefira injetá-la pelo gerenciador de segredos da hospedagem. Se a aplicação estiver atrás de um proxy reverso confiável, defina `TRUST_PROXY=true` para que os limites de requisições usem o IP real do cliente.

## Atualizações

__Vs 1.0.0__
* Versão inicial do projeto
