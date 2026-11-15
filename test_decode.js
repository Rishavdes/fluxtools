const hex = "f7 53 a5 10 be c3 4f 0a b2 c5 23 2b d7 97 2b 32";
console.log(Buffer.from(hex.replace(/ /g, ''), 'hex').toString('utf8'));
