const express = require('express')
const app = express()
app.use(express.json())

const path = require('path')
const sqlite3 = require('sqlite3')
const {open} = require('sqlite')

const filepath = path.join(__dirname, 'cricketMatchDetails.db')

// db linking
let db = null
const dblinking = async () => {
  try {
    db = await open({
      filename: filepath,
      driver: sqlite3.Database,
    })
    app.listen(3000, () => {
      console.log('SERVER IS RUNNING')
    })
  } catch (err) {
    console.log(`DB is not linked ${err.message}`)
  }
}
dblinking()

let snake_case_to_camel_case = dbquery => {
  return {
    playerId: dbquery.player_id,
    playerName: dbquery.player_name,
  }
}
// api 1
app.get('/players/', async (request, response) => {
  const dbquery = `
       SELECT * FROM  
       player_details 
       `
  let response_array = await db.all(dbquery)
  response.send(
    response_array.map(dbquery => snake_case_to_camel_case(dbquery)),
  )
})

// api 2
app.get('/players/:playerId/', async (request, response) => {
  const {playerId} = request.params
  const dbquery = `
  SELECT * FROM player_details 
  WHERE player_id = ${playerId} ; 
  `

  let response_array = await db.get(dbquery)
  const array = {
    playerId: response_array.player_id,
    playerName: response_array.player_name,
  }
  response.send(array)
})

// api 3

app.put('/players/:playerId/', async (request, response) => {
  const {playerName} = request.body
  const {playerId} = request.params
  const dbquery = `
     UPDATE player_details 
     SET 
        player_name = '${playerName}'
     
     WHERE player_id = ${playerId}  
    `

  await db.run(dbquery)
  response.send('Player Details Updated')
})

// api 4

app.get('/matches/:matchId/', async (request, response) => {
  const {matchId} = request.params
  const dbquery = `
  SELECT * FROM  
  match_details 
  WHERE match_id = ${matchId}; 
  `
  let array = await db.get(dbquery)
  const result = {
    matchId: array.match_id,
    match: array.match,
    year: array.year,
  }
  response.send(result)
})

// api 5
app.get('/players/:playerId/matches', async (request, response) => {
  const {playerId} = request.params
  const dbquery = `
  SELECT match_details.match_id , 
  match_details.match , 
  match_details.year
  FROM 
  match_details NATURAL JOIN player_match_score 
  WHERE player_match_score.player_id = ${playerId}
  `
  let array = await db.all(dbquery)
  response.send(
    array.map(match => ({
      matchId: match.match_id,
      match: match.match,
      year: match.year,
    })),
  )
})

// api 6

app.get('/matches/:matchId/players', async (request, response) => {
  const {matchId} = request.params
  const dbquery = `
  SELECT 
  player_details.player_id , player_details.player_name
  FROM 
  player_details NATURAL JOIN player_match_score 
  WHERE player_match_score.match_id = ${matchId}
  `
  let array = await db.all(dbquery)
  response.send(
    array.map(player => ({
      playerId: player.player_id,
      playerName: player.player_name,
    })),
  )
})

app.get('/players/:playerId/playerScores', async (request, response) => {
  const {playerId} = request.params
  const dbquery = `
  SELECT 
  player_id ,  
  SUM(score) ,
  SUM(fours) , 
  SUM(sixes)
  FROM 
  player_match_score 
  WHERE player_id = ${playerId}
  `
  const dbquery2 = `
 SELECT player_name FROM player_details 
 WHERE player_id = ${playerId}
 `
  let array = await db.get(dbquery)
  let array1 = await db.get(dbquery2)

  const result_array = {
    playerId: array.player_id,
    playerName: array1.player_name,
    totalScore: array['SUM(score)'],
    totalFours: array['SUM(fours)'],
    totalSixes: array['SUM(sixes)'],
  }
  response.send(result_array)
})

module.exports = app
