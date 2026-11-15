import pty
import os
import time

pid, fd = pty.fork()
if pid == 0:
    # Child
    os.execlp("python3", "python3", "-c", "name = input('Name: '); print(f'Hello {name}')")
else:
    # Parent
    time.sleep(0.5)
    print("Reading prompt:")
    print(os.read(fd, 1024).decode())
    os.write(fd, b"Bob\n")
    time.sleep(0.5)
    print("Reading output:")
    print(os.read(fd, 1024).decode())

