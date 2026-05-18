let pet;
let bubbles = [];
let food;
let ball;
let poops = [];
let font;

const IDLE = 0;
const EATING = 1;
const PLAYING = 2;
const POOPING = 3;

function setup() {
  createCanvas(800, 500);
  pet = new Dog();
  ball = new Ball();
  food = new Food();
}

function draw() {
  drawGarden();
  handleEffects();
  pet.update(ball, food);
  pet.show();
  drawUI();
}

// 繪製晴天花園背景
function drawGarden() {
  background(135, 206, 235); // 天藍色
  
  push();
  // 太陽
  noStroke();
  fill(255, 255, 0, 200);
  drawingContext.shadowBlur = 30;
  drawingContext.shadowColor = color(255, 255, 0);
  circle(width - 80, 80, 80);
  pop();
  
  // 雲朵
  noStroke();
  fill(255, 245);
  ellipse(150, 100, 80, 50);
  ellipse(190, 110, 90, 60);
  ellipse(450, 70, 100, 50);
  
  // 草地
  fill(50, 160, 50);
  rect(0, 350, width, 150);
  
  // 花草裝飾
  fill(255, 100, 100); circle(100, 380, 10);
  fill(255, 200, 0); circle(110, 385, 10);
  fill(100, 100, 255); circle(105, 382, 5);
}

function drawUI() {
  // 狀態欄背景
  push();
  fill(0, 150);
  rect(20, 20, 220, 160, 15);
  pop();
  
  fill(255);
  textSize(18);
  textAlign(LEFT);
  textStyle(BOLD);
  text(`飽足感: ${ceil(pet.hunger)}%`, 40, 55);
  text(`清潔度: ${ceil(pet.clean)}%`, 40, 85);
  text(`心情值: ${ceil(pet.happy)}%`, 40, 115);
  text(`環境便便: ${poops.length} 坨`, 40, 145);

  // 操作提示
  textStyle(NORMAL);
  textAlign(CENTER);
  textSize(18);
  fill(255);
  text("F: 餵食 | W: 清理/洗澡 | P: 玩球 | B: 大便(變小)", width/2, height - 20);
}

function keyPressed() {
  if (pet.state !== IDLE) return;

  if (key === 'f' || key === 'F') { food.spawn(); pet.state = EATING; }
  if (key === 'w' || key === 'W') { 
    pet.clean = constrain(pet.clean + 25, 0, 100);
    for(let i=0; i<30; i++) bubbles.push(new Bubble(pet.x, pet.y, pet.currentScale));
    poops = []; 
  }
  if ((key === 'p' || key === 'P') && pet.currentScale < 1.6) { ball.toss(); pet.state = PLAYING; }
  
  if (key === 'b' || key === 'B') {
    if (pet.hunger > 20) {
      pet.state = POOPING;
    }
  }
}

function handleEffects() {
  food.update(pet);
  food.show();
  
  // 顯示便便
  for (let p of poops) {
    p.show();
  }

  for (let i = bubbles.length - 1; i >= 0; i--) {
    bubbles[i].update();
    bubbles[i].show();
    if (bubbles[i].y < 0) bubbles.splice(i, 1);
  }
  
  ball.update();
  ball.show();
}

class Dog {
  constructor() {
    this.x = width / 2;
    this.homeX = width / 2;
    this.y = 380;
    this.hunger = 80;
    this.clean = 90;
    this.happy = 70;
    this.frame = 0;
    this.state = IDLE;
    this.dir = 1; 
    this.currentScale = 1.0;
    this.poopTimer = 0;
  }

  update(ball, food) {
    if (frameCount % 60 == 0) {
      this.hunger = constrain(this.hunger - 1, 0, 100);
      this.clean = constrain(this.clean - 0.2, 0, 100);
      this.happy = constrain(this.happy - 0.5, 0, 100);
    }
    
    // 體型隨飽足感變化
    let targetScale = map(this.hunger, 0, 100, 0.8, 2.0);
    this.currentScale = lerp(this.currentScale, targetScale, 0.05);
    
    // 髒東西抖動身體
    if (this.clean < 30 && random() < 0.05) {
      this.x += random(-5, 5);
    }

    switch (this.state) {
      case IDLE:
        this.dir = 1;
        this.frame += map(this.currentScale, 0.8, 2.0, 0.15, 0.05);
        break;
      case EATING:
        this.dir = (food.x > this.x) ? 1 : -1;
        if (food.active && food.y > this.y - 50 * this.currentScale) {
          this.hunger = constrain(this.hunger + 30, 0, 100);
          food.active = false;
          this.state = IDLE;
        }
        break;
      case PLAYING:
        let moveSpeed = map(this.currentScale, 0.8, 1.5, 0.1, 0.02);
        if (!ball.isHeld && ball.vy == 0) {
           this.x = lerp(this.x, ball.x - 50 * this.currentScale * this.dir, moveSpeed);
           if (abs(this.x - (ball.x - 50 * this.currentScale * this.dir)) < 10) ball.isHeld = true;
        }
        if (ball.isHeld) {
          this.x = lerp(this.x, this.homeX, moveSpeed);
          if (abs(this.x - this.homeX) < 10) { ball.reset(); this.state = IDLE; this.happy += 20; }
        }
        break;
      case POOPING:
        this.poopTimer++;
        this.x += sin(frameCount*2) * 2;
        if (this.poopTimer > 60) {
          poops.push(new Poop(this.x - 60 * this.currentScale, this.y + 10, this.currentScale));
          this.hunger = constrain(this.hunger - 25, 5, 100);
          this.clean -= 10;
          this.state = IDLE;
          this.poopTimer = 0;
        }
        break;
    }
  }

  show() {
    push();
    translate(this.x, this.y + sin(this.frame) * 3);
    // 開心或生病時改變頭的傾斜
    let headTilt = 0;
    if (this.happy > 80 && this.state === IDLE) headTilt = sin(frameCount*0.2)*0.1;
    if (this.happy < 30 || this.hunger < 30) headTilt = 0.2; 
    
    scale(this.currentScale * this.dir, this.currentScale); 
    
    // 影子
    fill(0, 30); ellipse(0, 20, 140, 40);

    let dogCol = color(240, 200, 110);
    let earCol = color(200, 150, 70);
    
    // 尾巴
    push();
    translate(-60, -10);
    // 開心快速擺動，難過下垂緩慢晃動
    let tailSwing = (this.happy > 80) ? sin(frameCount * 0.5) * 0.8 : sin(frameCount * 0.1) * 0.2;
    let tailAngle = (this.state === POOPING) ? 0.8 : (this.happy < 40) ? 0.5 + tailSwing : tailSwing;
    rotate(tailAngle);
    fill(dogCol); ellipse(0, 0, 60, 25);
    pop();

    // 身體
    fill(dogCol); ellipse(0, -10, 120, 80);

    // 頭部
    push();
    translate(45, -45);
    rotate(headTilt);
    fill(dogCol); ellipse(0, 0, 75, 70);
    fill(earCol); ellipse(-25, 15, 25, 50); ellipse(25, 15, 25, 50);
    
    this.drawExpression(); // 新增的情緒表情函式
    
    fill(30); ellipse(0, 12, 18, 13); // 鼻子
    pop();
    pop();
  }

  // --- 表情系統核心函式 ---
  drawExpression() {
    push();
    fill(0);
    noStroke();

    // 判斷當前情緒
    let isSad = this.happy < 30 || this.hunger < 30 || this.clean < 30;
    let isVerySad = this.happy < 15 && this.hunger < 15;
    let isHappy = this.happy > 80 && this.hunger > 50 && this.clean > 50;
    let isDirty = this.clean < 30;

    // 眼睛表情
    if (this.state === POOPING || isDirty) { // 用力或覺得髒
      stroke(0); strokeWeight(2.5); noFill();
      // > < 形眼睛
      line(-25, -5, -15, 5); line(-25, 5, -15, -5); 
      line(15, -5, 25, 5); line(15, 5, 25, -5);
    } else if (isVerySad) { // 極度難過
      // 悲傷垂眼
      ellipse(-18, 0, 12, 16); ellipse(18, 0, 12, 16);
      fill(255); circle(-18, 2, 5); circle(18, 2, 5); // 高光下移
    } else if (isHappy) { // 開心
      stroke(0); strokeWeight(3); noFill();
      // ^^ 形眼睛
      arc(-18, 0, 15, 15, PI, 0); arc(18, 0, 15, 15, PI, 0);
    } else { // 普通狀態
      noStroke(); fill(0);
      ellipse(-18, 0, 10, 12); ellipse(18, 0, 10, 12);
      fill(255); circle(-20, -2, 4); circle(16, -2, 4); // 普通高光
    }

    // 嘴巴與舌頭
    push();
    translate(0, 25);
    fill(255, 120, 120);
    noStroke();
    
    if (this.state === EATING && this.eatTimer > 0) { // 吃東西咀嚼
      let chew = map(sin(frameCount*1.2), -1, 1, 0.3, 1.3);
      scale(1, chew);
      ellipse(0, 0, 15, 18);
    } else if (isVerySad) { // 極度難過嘴倒V
      noFill(); stroke(0); strokeWeight(2);
      arc(0, 0, 20, 10, PI+0.5, TWO_PI-0.5);
    } else if (this.hunger < 30) { // 飢餓吐舌頭
      scale(1.2, 0.8); ellipse(0, 0, 18, 20);
    } else if (isHappy) { // 開心笑臉
       let chew = map(sin(frameCount*0.5), -1, 1, 0.8, 1.2); // 笑時舌頭會動
       scale(1, chew);
       ellipse(0, 0, 18, 22);
    } else { // 普通小嘴
       fill(0); ellipse(0, 0, 3, 3);
    }
    pop();

    pop();
  }
}

class Poop {
  constructor(x, y, s) { this.x = x; this.y = y; this.s = s; }
  show() { push(); translate(this.x, this.y); scale(this.s); fill(100, 60, 30); noStroke(); ellipse(0, 0, 30, 20); ellipse(0, -8, 20, 15); pop(); }
}

class Bubble {
  constructor(x, y, petScale) {
    this.x = x + random(-80, 80) * petScale;
    this.y = y + random(-60, 10) * petScale;
    this.size = random(15, 35) * petScale;
    this.speed = random(2, 5);
  }
  update() { this.y -= this.speed; }
  show() { fill(200, 240, 255, 150); noStroke(); circle(this.x, this.y, this.size); }
}

class Ball {
  constructor() { this.reset(); }
  reset() { this.x = -150; this.y = 410; this.vx = 0; this.vy = 0; this.isHeld = false; }
  toss() { this.x = pet.x + 50; this.y = pet.y - 20; this.vx = random(8, 12); this.vy = -12; }
  update() {
    if (this.isHeld) { this.x = pet.x + 60 * pet.dir; this.y = pet.y - 30; }
    else if (this.y < 410 || this.vy < 0) { this.x += this.vx; this.y += this.vy; this.vy += 0.8; }
    else { this.y = 410; this.vy = 0; this.vx *= 0.95; }
  }
  show() { fill(255, 50, 50); circle(this.x, this.y, 25); }
}

class Food {
  constructor() { this.active = false; this.x = 0; this.y = 0; }
  spawn() { this.active = true; this.x = random(pet.x + 100, width - 50); this.y = 0; }
  update(pet) { if (this.active && this.y < 400) this.y += 10; }
  show() { if (this.active) { fill(255); rect(this.x, this.y, 30, 15, 5); } }
}