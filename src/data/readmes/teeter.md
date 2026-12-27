# Teeter: my Self-Balancing Robot

a palm-sized two wheeled robot that balances itself upright, running on my own rp2040 board with an imu and a tuned pid control loop

i wanted a hardware project i could finish over winter break that's small but still actually hard. a robot on two wheels should just fall over, so the whole trick is reading the tilt from an imu hundreds of times a second and driving the motors under it fast enough to catch itself before it tips. i'm designing the pcb myself in kicad, the chassis in onshape, and writing the firmware from scratch, then tuning the pid loop until it can stand still, take a push, and drive around without falling. the whole thing will be open sourced when it's done.

this comes out of years of tinkering with electronics and pcbs, like my pokemon devboard and hackpad, plus time spent building and coding in vex robotics, where i got used to designing things from scratch. i want to show that i can take a robot from a blank schematic to something that balances on its own.


i already have a rough BOM that i had in mind

| item | cost |
|---|---|
| rp2040 board (xiao rp2040, or my own pokemon devboard) | $5 |
| mpu6050 imu breakout (gyro + accelerometer) | $5 |
| 2x n20 gear motors with encoders | $20 |
| drv8833 dual motor driver | $5 |
| 2x 43mm wheels | $8 |
| 2s lipo battery (7.4v, ~800mah) + balance charger | $25 |
| 5v buck regulator | $4 |
| custom pcb (5 boards from jlcpcb) | $10 |
| misc: power switch, connectors, screws, 3d printed chassis | $8 |
| **total** | **$90** |
