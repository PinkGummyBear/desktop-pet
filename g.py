"""
STEP 8 - Polish = the finished game (this is your final program)
----------------------------------------------------------------
What we add on top of step 7:
  * opening image: shows img/opening_image.png for 3 seconds on launch.
    If the file isn't there the game just skips it (no crash), and the
    window stays responsive during the 3 seconds (no time.sleep).
  * a soft vertical gradient behind the start and game-over screens
  * smaller fonts for big numbers (128, 1024, ...) so they fit the tile
  * TILE_COLORS.get(...) so a value above 2048 can't crash the game

When you run it: opening image (if you have one) -> start screen with
gradient -> play -> game over / 2048 screen -> Retry.
"""
import os
import random
import sys
import pygame

# ---------- constants ----------
GRID_SIZE = 4
CELL_SIZE = 150
WIDTH, HEIGHT = GRID_SIZE * CELL_SIZE, GRID_SIZE * CELL_SIZE
FPS = 60
OPENING_IMAGE_PATH = "img/opening_image.png"
OPENING_SECONDS = 3

BACKGROUND_COLOR = (250, 248, 239)
TEXT_COLOR = (119, 110, 101)
GRID_LINE_COLOR = (187, 173, 160)
TILE_COLORS = {
    0: (205, 193, 180), 2: (238, 228, 218), 4: (237, 224, 200),
    8: (242, 177, 121), 16: (245, 149, 99), 32: (246, 124, 95),
    64: (246, 94, 59), 128: (237, 207, 114), 256: (237, 204, 97),
    512: (237, 200, 80), 1024: (237, 197, 63), 2048: (237, 194, 46),
}
BIG_TILE_COLOR = (60, 58, 50)     # anything above 2048
KEY_TO_DIRECTION = {
    pygame.K_UP: "up", pygame.K_DOWN: "down",
    pygame.K_LEFT: "left", pygame.K_RIGHT: "right",
}

# ---------- pygame setup ----------
pygame.init()
screen = pygame.display.set_mode((WIDTH, HEIGHT))
pygame.display.set_caption("2048 Game")
clock = pygame.time.Clock()

font = pygame.font.SysFont(None, 36)
title_font = pygame.font.SysFont(None, 60)
tile_fonts = {
    "small": pygame.font.SysFont(None, 48),   # 2 .. 64
    "medium": pygame.font.SysFont(None, 40),  # 128 .. 512
    "large": pygame.font.SysFont(None, 32),   # 1024 and up
}

score = 0
high_score = 0


# ---------- UI pieces ----------
class Button:
    def __init__(self, text, position, size):
        self.rect = pygame.Rect(position, size)
        self.text = text
        self.default_color = (187, 173, 160)
        self.hover_color = (150, 150, 150)
        self.font = pygame.font.SysFont(None, 30)

    def draw(self, surface):
        hovered = self.rect.collidepoint(pygame.mouse.get_pos())
        pygame.draw.rect(surface, self.hover_color if hovered else self.default_color, self.rect)
        label = self.font.render(self.text, True, TEXT_COLOR)
        surface.blit(label, label.get_rect(center=self.rect.center))

    def is_clicked(self, event):
        return (event.type == pygame.MOUSEBUTTONDOWN and event.button == 1
                and self.rect.collidepoint(event.pos))


def make_gradient():
    """Vertical gradient, built once and reused every frame."""
    surface = pygame.Surface((WIDTH, HEIGHT))
    top, bottom = (250, 248, 239), (236, 230, 214)
    for y in range(HEIGHT):
        t = y / (HEIGHT - 1)
        color = tuple(int(a + (b - a) * t) for a, b in zip(top, bottom))
        pygame.draw.line(surface, color, (0, y), (WIDTH, y))
    return surface


# ---------- board logic ----------
def add_new_tile(board):
    empty_cells = [(r, c) for r in range(GRID_SIZE) for c in range(GRID_SIZE) if board[r][c] == 0]
    if empty_cells:
        r, c = random.choice(empty_cells)
        board[r][c] = random.choice([2, 4])


def initialize_board():
    board = [[0] * GRID_SIZE for _ in range(GRID_SIZE)]
    add_new_tile(board)
    add_new_tile(board)
    return board


def merge(line):
    """Slide one line to the left. Returns (new_line, points_gained)."""
    line = [v for v in line if v != 0]
    merged_line = []
    gained = 0
    i = 0
    while i < len(line):
        if i + 1 < len(line) and line[i] == line[i + 1]:
            merged_line.append(line[i] * 2)
            gained += line[i] * 2
            i += 2
        else:
            merged_line.append(line[i])
            i += 1
    merged_line += [0] * (GRID_SIZE - len(merged_line))
    return merged_line, gained


def move(board, direction):
    """Move/merge the whole board. Returns True if anything changed."""
    global score
    changed = False
    horizontal = direction in ("left", "right")
    reverse = direction in ("right", "down")
    for k in range(GRID_SIZE):
        line = board[k][:] if horizontal else [board[r][k] for r in range(GRID_SIZE)]
        if reverse:
            line.reverse()
        new_line, gained = merge(line)
        score += gained
        if reverse:
            new_line.reverse()
        if horizontal:
            if board[k] != new_line:
                changed = True
            board[k] = new_line
        else:
            for r in range(GRID_SIZE):
                if board[r][k] != new_line[r]:
                    changed = True
                board[r][k] = new_line[r]
    return changed


def has_moves(board):
    for r in range(GRID_SIZE):
        for c in range(GRID_SIZE):
            if board[r][c] == 0:
                return True
            if c + 1 < GRID_SIZE and board[r][c] == board[r][c + 1]:
                return True
            if r + 1 < GRID_SIZE and board[r][c] == board[r + 1][c]:
                return True
    return False


def has_won(board):
    return any(2048 in row for row in board)


def new_game():
    global score
    score = 0
    return initialize_board()


# ---------- drawing ----------
def draw_tile(row, col, value):
    x = col * CELL_SIZE
    y = row * CELL_SIZE
    color = TILE_COLORS.get(value, BIG_TILE_COLOR)
    pygame.draw.rect(screen, color, (x, y, CELL_SIZE, CELL_SIZE))
    if value != 0:
        size = "small" if value < 100 else "medium" if value < 1000 else "large"
        text_color = (249, 246, 242) if value > 4 else TEXT_COLOR
        text = tile_fonts[size].render(str(value), True, text_color)
        screen.blit(text, text.get_rect(center=(x + CELL_SIZE // 2, y + CELL_SIZE // 2)))


def draw_grid_lines():
    for i in range(GRID_SIZE + 1):
        pygame.draw.line(screen, GRID_LINE_COLOR, (0, i * CELL_SIZE), (WIDTH, i * CELL_SIZE), 2)
        pygame.draw.line(screen, GRID_LINE_COLOR, (i * CELL_SIZE, 0), (i * CELL_SIZE, HEIGHT), 2)


def draw_board(board):
    screen.fill(BACKGROUND_COLOR)
    for r in range(GRID_SIZE):
        for c in range(GRID_SIZE):
            draw_tile(r, c, board[r][c])
    draw_grid_lines()
    screen.blit(font.render("Score: " + str(score), True, TEXT_COLOR), (10, 10))


def draw_start_screen(gradient, start_button):
    screen.blit(gradient, (0, 0))
    title = title_font.render("2048 Game", True, TEXT_COLOR)
    screen.blit(title, (WIDTH // 2 - title.get_width() // 2, HEIGHT // 4))
    start_button.draw(screen)


def draw_game_over_screen(gradient, won, retry_button):
    screen.blit(gradient, (0, 0))
    title = title_font.render("You made 2048!" if won else "Game Over!", True, TEXT_COLOR)
    screen.blit(title, (WIDTH // 2 - title.get_width() // 2, HEIGHT // 4 - title.get_height() // 2))
    score_text = font.render("Your Score: " + str(score), True, TEXT_COLOR)
    high_text = font.render("High Score: " + str(high_score), True, TEXT_COLOR)
    screen.blit(score_text, (WIDTH // 2 - score_text.get_width() // 2, HEIGHT // 2 - score_text.get_height() // 2))
    screen.blit(high_text, (WIDTH // 2 - high_text.get_width() // 2, HEIGHT // 2 + 30))
    retry_button.draw(screen)


def show_opening_screen(path):
    """Show an image for a few seconds while still handling window events."""
    if not os.path.exists(path):
        return
    image = pygame.transform.scale(pygame.image.load(path), (WIDTH, HEIGHT))
    screen.blit(image, (0, 0))
    pygame.display.flip()
    end_time = pygame.time.get_ticks() + OPENING_SECONDS * 1000
    while pygame.time.get_ticks() < end_time:
        for event in pygame.event.get():
            if event.type == pygame.QUIT:
                pygame.quit()
                sys.exit()
        clock.tick(FPS)


# ---------- main loop ----------
def main():
    global high_score

    show_opening_screen(OPENING_IMAGE_PATH)

    gradient = make_gradient()
    start_button = Button("Start", (WIDTH // 2 - 75, HEIGHT // 2), (150, 50))
    retry_button = Button("Retry", (WIDTH // 2 - 75, HEIGHT // 2 + 80), (150, 50))

    state = "start"            # "start", "playing" or "over"
    board = initialize_board()
    won = False

    while True:
        # --- events ---
        for event in pygame.event.get():
            if event.type == pygame.QUIT:
                pygame.quit()
                sys.exit()

            if state == "start":
                if start_button.is_clicked(event):
                    board = new_game()
                    state = "playing"

            elif state == "playing":
                if event.type == pygame.KEYDOWN and event.key in KEY_TO_DIRECTION:
                    if move(board, KEY_TO_DIRECTION[event.key]):
                        add_new_tile(board)
                        won = has_won(board)
                        if won or not has_moves(board):
                            high_score = max(high_score, score)
                            state = "over"

            elif state == "over":
                if retry_button.is_clicked(event):
                    board = new_game()
                    state = "playing"

        # --- draw ---
        if state == "start":
            draw_start_screen(gradient, start_button)
        elif state == "playing":
            draw_board(board)
        else:
            draw_game_over_screen(gradient, won, retry_button)

        pygame.display.flip()
        clock.tick(FPS)


if __name__ == "__main__":
    main()