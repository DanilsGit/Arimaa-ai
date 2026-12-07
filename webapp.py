"""HTTP interface for the original Arimaa game. Games live in memory only."""
from pathlib import Path
from threading import RLock
from uuid import uuid4

import numpy as np
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from draw_logic import create_board
from moving import click_controller_steps, fall_in_trap
from victories import check_Victories
from IA2 import minimax, applly_one_move

ROOT = Path(__file__).resolve().parent
app = FastAPI()
app.mount('/assets', StaticFiles(directory=ROOT / 'images'), name='assets')
app.mount('/web', StaticFiles(directory=ROOT / 'web'), name='web')
games = {}
lock = RLock()

class Click(BaseModel):
    row: int = Field(ge=0, le=7)
    col: int = Field(ge=0, le=7)

def state(g):
    return {'board': g['board'].tolist(), 'highlights': g['matrix'].tolist(),
            'moves': g['moves'], 'winner': g['winner'], 'turn': g['turn']}

def game(game_id):
    if game_id not in games:
        raise HTTPException(404, 'Game not found. Start a new game.')
    return games[game_id]

def ai_turn(g, events):
    g['winner'] = check_Victories(g['board'])
    if not g['winner']:
        result = minimax(g['board'].copy(), 1, True)
        for start, end in result['moves']:
            piece = int(g['board'][start])
            g['board'] = applly_one_move(g['board'], (start, end))
            events.append({'from': start, 'to': end, 'piece': piece,
                           'board': g['board'].tolist(), 'actor': 'ai'})
        g['winner'] = check_Victories(g['board'])
    g.update(moves=4, matrix=np.zeros((8, 8), dtype=int), selected=None, attacker=None, target=None, turn='player')

@app.get('/')
def index():
    return FileResponse(ROOT / 'web' / 'index.html')

@app.post('/api/games')
def new_game():
    with lock:
        if len(games) >= 128:
            games.pop(next(iter(games)))
        game_id = uuid4().hex
        games[game_id] = dict(board=create_board(), matrix=np.zeros((8, 8), dtype=int),
                              moves=4, selected=None, attacker=None, target=None, winner=None, turn='player')
        return {'id': game_id, **state(games[game_id])}

@app.post('/api/games/{game_id}/click')
def click(game_id: str, click: Click):
    with lock:
        g = game(game_id)
        if g['winner']:
            raise HTTPException(409, 'The game has ended.')
        if g['turn'] != 'player':
            raise HTTPException(409, 'It is the AI turn.')
        cell = (click.row, click.col)
        before = g['board'].copy()
        mark = int(g['matrix'][cell])
        selected, attacker, target, remaining = g['selected'], g['attacker'], g['target'], g['moves']
        if mark in (2, 3) and remaining < 2 and attacker is not None and target is not None:
            return {**state(g), 'events': [], 'notice': {'cell': attacker, 'message': 'Not enough steps!'}}
        g['matrix'], g['moves'], g['selected'], g['board'], g['attacker'], g['target'] = click_controller_steps(
            g['matrix'], cell, g['board'], g['moves'], g['selected'], g['attacker'], g['target'], 1)
        g['board'] = fall_in_trap(g['board'])
        events = []
        sequence = []
        if mark == 1 and selected is not None and g['moves'] == remaining - 1:
            sequence = [(selected, cell)]
        elif mark == 2 and attacker is not None and target is not None and g['moves'] == remaining - 2:
            sequence = [(target, cell), (attacker, target)]
        elif mark == 3 and attacker is not None and target is not None and g['moves'] == remaining - 2:
            sequence = [(attacker, cell), (target, attacker)]
        for index, (start, end) in enumerate(sequence):
            piece = int(before[start])
            before[end], before[start] = before[start], 0
            snapshot = g['board'] if index == len(sequence) - 1 else before
            events.append({'from': start, 'to': end, 'piece': piece,
                           'board': snapshot.tolist(), 'actor': 'player'})
        g['winner'] = check_Victories(g['board'])
        if g['moves'] == 0 and not g['winner']:
            g['turn'] = 'ai'
        return {**state(g), 'events': events}

@app.post('/api/games/{game_id}/pass')
def pass_turn(game_id: str):
    with lock:
        g = game(game_id)
        if g['winner'] or g['turn'] != 'player' or g['moves'] == 4:
            raise HTTPException(409, 'Take at least one step before passing.')
        g['turn'] = 'ai'
        return {**state(g), 'events': []}

@app.post('/api/games/{game_id}/ai')
def play_ai(game_id: str):
    with lock:
        g = game(game_id)
        if g['winner'] or g['turn'] != 'ai':
            raise HTTPException(409, 'It is not the AI turn.')
        events = []
        ai_turn(g, events)
        return {**state(g), 'events': events}
