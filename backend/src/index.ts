import express from "express";
import pg from "pg";
import { HDNodeWallet } from "ethers6";
import { mnemonicToSeedSync } from "bip39";
import { MNUENOMICS, DATABASE_URL, BINANCE_USER_TABLE, userDerivationPath } from "./config.js";
import cors from "cors";
import { Client } from "pg";

const client = new Client(DATABASE_URL);
client.connect();


const seed = mnemonicToSeedSync(MNUENOMICS);

const app = express();
app.use(express.json());
app.use(cors());

app.post("/signup", async (req, res) => {
    console.log(req.body)
    const username = req.body.username;
    const password = req.body.password;

    try {
        const rows = await client.query(
            `INSERT INTO "${BINANCE_USER_TABLE}" (username, password, "depositeAddress", "privateKey", balance) VALUES($1, $2, $3, $4, $5) RETURNING id`,
            [username, password, "", "", "0"]
        );

        const userId = rows.rows[0].id;
        const hdNode = HDNodeWallet.fromSeed(seed);
        const child = hdNode.derivePath(userDerivationPath(userId));

        await client.query(
            `UPDATE "${BINANCE_USER_TABLE}" SET "depositeAddress"=$1, "privateKey"=$2 WHERE id=$3`,
            [child.address, child.privateKey, userId]
        );

        res.json({ userId });

    } catch (e: any) {
        
        if (e.code === '23505') {
            res.status(400).json({ error: "Username already exists!" });
        } else {
            res.status(500).json({ error: "Something went wrong" });
        }
    }
})

app.get("/depositAddress/:userId", (req, res) =>{
    
})

app.listen(3000, () => {
  console.log("Server running on port 3000"); 
});